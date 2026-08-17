const assert = require('node:assert/strict');
const { googleSignIn } = require('../controllers/auth.controller.js');

(async () => {
  let statusCode = null;
  let payload = null;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      payload = data;
      return this;
    },
    send(data) {
      payload = data;
      return this;
    },
  };

  await googleSignIn({ body: {} }, res);

  assert.equal(statusCode, 400, 'Expected 400 for missing idToken/email');
  assert.deepEqual(payload, { message: 'Email və idToken tələb olunur' });
 
  console.log('google-auth smoke test passed');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
