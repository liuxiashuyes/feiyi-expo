const authService = require('../services/auth.service');
const { ok } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { badRequest } = require('../utils/errors');
const { requireString } = require('../utils/validate');

const login = asyncHandler(async (req, res) => {
  const username = requireString(req.body.username, '账号', { max: 50 });
  const password = requireString(req.body.password, '密码', { min: 6, max: 64 });
  if (!username || !password) throw badRequest('账号或密码不能为空');

  const result = await authService.login({ username, password, ip: req.ip });
  return ok(res, result, '登录成功');
});

const me = asyncHandler(async (req, res) => ok(res, await authService.currentUser(req.user.id)));

const logout = asyncHandler(async (req, res) => ok(res, { loggedOut: true }, '已退出登录'));

module.exports = { login, me, logout };
