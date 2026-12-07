/**
 * 清理自测/合规脚本留下的测试数据
 *
 * 背景：api-selftest.js 与 compliance-check.js 会真实写入留言、草稿项目与上传文件，
 * 这些数据若留在库里，会出现在管理端截图与答辩演示中（例如「限流测试第 N 次提交」）。
 * 本脚本只删除带明确测试标记的记录，不动种子数据，可反复执行。
 *
 * 用法：node scripts/clean-qa-residue.js
 */
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const TEST_NICKNAMES = ['限流测试', 'XSS测试', '测试员'];
const TEST_ITEM_PREFIX = '自测临时项目';
const TEST_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', '202612');

async function main() {
  const before = {
    messages: (await db('messages').count({ n: '*' }).first()).n,
    items: (await db('heritage_items').count({ n: '*' }).first()).n,
  };

  const delMessages = await db('messages')
    .whereIn('nickname', TEST_NICKNAMES)
    .orWhere('content', 'like', '%<script>%')
    .orWhere('content', 'like', '%提交测试%')
    .del();

  const delItems = await db('heritage_items')
    .where('name', 'like', `${TEST_ITEM_PREFIX}%`)
    .del();

  let delFiles = 0;
  if (fs.existsSync(TEST_UPLOAD_DIR)) {
    for (const f of fs.readdirSync(TEST_UPLOAD_DIR)) {
      fs.unlinkSync(path.join(TEST_UPLOAD_DIR, f));
      delFiles += 1;
    }
    if (fs.readdirSync(TEST_UPLOAD_DIR).length === 0) fs.rmdirSync(TEST_UPLOAD_DIR);
  }

  const after = {
    messages: (await db('messages').count({ n: '*' }).first()).n,
    items: (await db('heritage_items').count({ n: '*' }).first()).n,
  };

  console.log(`留言: ${before.messages} -> ${after.messages}（删除 ${delMessages} 条测试留言）`);
  console.log(`项目: ${before.items} -> ${after.items}（删除 ${delItems} 条自测草稿）`);
  console.log(`上传: 删除 ${delFiles} 个测试文件`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.destroy());
