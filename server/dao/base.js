const db = require('../config/db');

/**
 * 通用 DAO 工厂。
 * 只负责数据访问，禁止在此写业务判断。
 * 所有条件均通过 knex 参数绑定，杜绝字符串拼接 SQL。
 */
function createDao(table, { defaultOrder = ['sort', 'asc'], softDelete = true } = {}) {
  const base = () => {
    const q = db(table);
    if (softDelete) q.whereNull('deleted_at');
    return q;
  };

  return {
    table,
    base,

    async list({ where = {}, keyword, keywordFields = [], page = 1, pageSize = 10, orderBy } = {}) {
      const apply = (q) => {
        Object.entries(where).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== '') q.where(k, v);
        });
        if (keyword && keywordFields.length) {
          q.where((b) => {
            keywordFields.forEach((f, i) => {
              if (i === 0) b.where(f, 'like', `%${keyword}%`);
              else b.orWhere(f, 'like', `%${keyword}%`);
            });
          });
        }
        return q;
      };

      const countRow = await apply(base()).count({ c: '*' }).first();
      const total = Number(countRow ? countRow.c : 0);

      const [col, dir] = orderBy || defaultOrder;
      const rows = await apply(base())
        .orderBy(col, dir || 'asc')
        .orderBy('id', 'desc')
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      return { rows, total };
    },

    async findById(id) {
      return base().where('id', id).first();
    },

    async findOne(where) {
      return base().where(where).first();
    },

    async exists(where) {
      const row = await base().where(where).first('id');
      return Boolean(row);
    },

    async create(data) {
      const [id] = await db(table).insert(data);
      const row = await db(table).where('id', id).first();
      return row;
    },

    async update(id, data) {
      await db(table).where('id', id).update({ ...data, updated_at: db.fn.now() });
      return db(table).where('id', id).first();
    },

    async remove(id) {
      if (softDelete) {
        await db(table).where('id', id).update({ deleted_at: db.fn.now() });
        return true;
      }
      await db(table).where('id', id).del();
      return true;
    },

    async hardDeleteBy(where) {
      return db(table).where(where).del();
    },
  };
}

module.exports = { createDao };
