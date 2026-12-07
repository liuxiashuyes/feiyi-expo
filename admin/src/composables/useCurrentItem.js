import { computed, ref, watch } from 'vue';
import { itemApi } from '../api/modules';

const ITEM_KEY = 'feiyi_current_item_id';

// 跨页面共享"当前项目"，刷新后仍保留
const items = ref([]);
const itemId = ref(Number(localStorage.getItem(ITEM_KEY)) || null);

watch(itemId, (v) => {
  if (v) localStorage.setItem(ITEM_KEY, String(v));
});

export function useCurrentItem() {
  async function loadItems() {
    const data = await itemApi.list({ page: 1, pageSize: 50 });
    items.value = data.list || [];
    const exists = items.value.some((it) => it.id === itemId.value);
    if (!exists) itemId.value = items.value[0]?.id ?? null;
    return items.value;
  }

  const currentItem = computed(() => items.value.find((it) => it.id === itemId.value) || null);

  return { items, itemId, currentItem, loadItems };
}
