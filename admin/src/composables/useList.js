import { reactive } from 'vue';

/**
 * 列表页通用状态与加载逻辑。
 * 只负责"取数 + 分页 + 关键词"，业务动作（增删改）留在各自页面。
 */
export function useList(fetcher, { pageSize = 10, query = {} } = {}) {
  const state = reactive({
    list: [],
    total: 0,
    page: 1,
    pageSize,
    loading: false,
    query: { ...query },
  });

  async function load() {
    state.loading = true;
    try {
      const data = await fetcher({
        page: state.page,
        pageSize: state.pageSize,
        ...state.query,
      });
      state.list = data.list || [];
      state.total = data.pagination?.total || 0;
    } finally {
      state.loading = false;
    }
  }

  function search() {
    state.page = 1;
    return load();
  }

  function onPageChange(page) {
    state.page = page;
    return load();
  }

  function onSizeChange(size) {
    state.pageSize = size;
    state.page = 1;
    return load();
  }

  return { state, load, search, onPageChange, onSizeChange };
}

/** 空值展示统一占位 */
export const dash = (v) => (v === null || v === undefined || v === '' ? '—' : v);
