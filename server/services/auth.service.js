const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const dao = require('../dao');
const { unauthorized, forbidden } = require('../utils/errors');

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
  };
}

async function login({ username, password, ip }) {
  const user = await dao.users.findOne({ username });
  // 账号不存在与密码错误返回同一文案，避免枚举账号
  if (!user) throw unauthorized('账号或密码不正确');
  if (Number(user.status) !== 1) throw forbidden('账号已停用，请联系管理员');

  const matched = await bcrypt.compare(password, user.password_hash);
  if (!matched) throw unauthorized('账号或密码不正确');

  const token = jwt.sign(
    { username: user.username, role: user.role },
    config.jwt.secret,
    { subject: String(user.id), expiresIn: config.jwt.expiresIn }
  );

  await dao.auditLogs.create({
    user_id: user.id,
    action: 'auth.login',
    target_type: 'user',
    target_id: user.id,
    detail_json: null,
    ip: ip || null,
  });

  return { token, user: publicUser(user) };
}

async function currentUser(id) {
  const user = await dao.users.findById(id);
  if (!user) throw unauthorized();
  return publicUser(user);
}

module.exports = { login, currentUser, publicUser };
