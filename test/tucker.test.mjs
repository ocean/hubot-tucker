import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Adapter, Robot, TextMessage, User } from 'hubot';
import load from '../index.js';

const QUOTE = 'Fuckity bye!';
const ENV_VARS = ['HUBOT_TUCKER_OFF', 'HUBOT_LESS_MALCOLM', 'HUBOT_TUCKER_BYLINE'];

class TestAdapter extends Adapter {
  sent = [];

  async send(envelope, ...strings) {
    this.sent.push(...strings);
  }
}

// Load the plugin the way Hubot does, say something, and return the replies.
async function say(text, scripts, { name = 'hubot', alias = false } = {}) {
  const adapter = new TestAdapter();
  const robot = new Robot(adapter, false, name, alias);
  adapter.robot = robot;
  robot.Response = class extends robot.Response {
    random() {
      return QUOTE;
    }
  };
  await load(robot, scripts);
  await robot.receive(new TextMessage(new User('1', { name: 'bob', room: 'test' }), text, '1'));
  return adapter.sent;
}

describe('hubot-tucker', () => {
  const clearEnv = () => ENV_VARS.forEach((name) => delete process.env[name]);
  beforeEach(clearEnv);
  afterEach(clearEnv);

  describe('hubot tucker <person>', () => {
    it('abuses the user', async () => {
      assert.deepEqual(await say('hubot tucker me'), [`Malcolm was talking about you earlier, he said "${QUOTE}"`]);
    });

    for (const person of ['Alan', 'Christopher Pyne']) {
      it(`abuses ${person}`, async () => {
        assert.deepEqual(await say(`hubot tucker ${person}`), [`I heard Malcolm talking to ${person}, he said "${QUOTE}"`]);
      });
    }

    it('keeps a sharp eye out when asked to abuse Malcolm', async () => {
      assert.deepEqual(await say('hubot tucker Malcolm'), ["I'm watching you, you cheeky fucker."]);
    });
  });

  describe('mentions', () => {
    for (const text of ['who is this tucker guy?', 'who is this Malcolm guy?', 'ask malc', "that's Malcolm's desk", 'Malcolm Tucker!', 'hubot who is tucker', 'hubot tucker', 'does hubot like Malcolm Tucker?']) {
      it(`replies once to "${text}"`, async () => {
        assert.deepEqual(await say(text), [`"${QUOTE}"`]);
      });
    }

    for (const text of ['hello', 'a malcontent employee']) {
      it(`ignores "${text}"`, async () => {
        assert.deepEqual(await say(text), []);
      });
    }
  });

  describe('bot names', () => {
    it('replies once when addressed by alias', async () => {
      assert.deepEqual(await say('/tucker Alan', undefined, { alias: '/' }), [`I heard Malcolm talking to Alan, he said "${QUOTE}"`]);
    });

    it('does not react to its own name when the bot is called Tucker', async () => {
      assert.deepEqual(await say('tucker help', undefined, { name: 'Tucker' }), []);
    });
  });

  describe('configuration', () => {
    for (const value of ['true', '1']) {
      it(`HUBOT_TUCKER_OFF=${value} silences everything`, async () => {
        process.env.HUBOT_TUCKER_OFF = value;
        assert.deepEqual(await say('hubot tucker me'), []);
        assert.deepEqual(await say('Malcolm'), []);
      });

      it(`HUBOT_LESS_MALCOLM=${value} ignores Malcolm but not Tucker`, async () => {
        process.env.HUBOT_LESS_MALCOLM = value;
        assert.deepEqual(await say('Malcolm'), []);
        assert.deepEqual(await say('tucker'), [`"${QUOTE}"`]);
      });

      it(`HUBOT_TUCKER_BYLINE=${value} signs quotes`, async () => {
        process.env.HUBOT_TUCKER_BYLINE = value;
        assert.deepEqual(await say('tucker'), [`"${QUOTE}" -- Malcolm Tucker`]);
        assert.deepEqual(await say('Malcolm'), [`"${QUOTE}" -- Malcolm Tucker`]);
      });
    }

    for (const value of ['', 'false', 'FALSE', '0', 'no', 'off']) {
      it(`treats "${value}" as disabled`, async () => {
        ENV_VARS.forEach((name) => { process.env[name] = value; });
        assert.deepEqual(await say('Malcolm'), [`"${QUOTE}"`]);
        assert.deepEqual(await say('tucker'), [`"${QUOTE}"`]);
      });
    }
  });

  describe('script selection', () => {
    it('loads scripts matching "*" or their file name', async () => {
      assert.equal((await say('tucker', '*')).length, 1);
      assert.equal((await say('tucker', ['tucker.js'])).length, 1);
    });

    it('skips scripts that were not asked for', async () => {
      assert.deepEqual(await say('tucker', ['other.js']), []);
    });
  });
});
