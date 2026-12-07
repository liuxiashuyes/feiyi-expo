<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title serif">留言审核</h1>
        <p class="page-desc">
          留言默认待审，通过后移动端才展示；联系方式在列表里已脱敏，接口不返回明文。
        </p>
      </div>
      <el-button :icon="Refresh" :loading="state.loading" @click="load">刷新</el-button>
    </div>

    <div class="panel">
      <el-tabs v-model="state.query.status" class="tabs" @tab-change="onTabChange">
        <el-tab-pane label="待审核" name="pending" />
        <el-tab-pane label="已通过" name="approved" />
        <el-tab-pane label="已拒绝" name="rejected" />
        <el-tab-pane label="全部" name="" />
      </el-tabs>

      <div class="table-wrap">
        <el-table v-loading="state.loading" :data="state.list" row-key="id">
          <el-table-column prop="nickname" label="昵称" width="130" />
          <el-table-column prop="content" label="内容" min-width="320">
            <template #default="{ row }">
              <span class="content">{{ row.content }}</span>
            </template>
          </el-table-column>
          <el-table-column label="联系方式" width="140">
            <template #default="{ row }">
              <span class="mono muted">{{ row.contact || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag size="small" effect="plain" :type="tagType(row.status)">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="提交时间" width="170">
            <template #default="{ row }">
              <span class="mono muted">{{ row.createdAt }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="190" fixed="right">
            <template #default="{ row }">
              <el-button
                v-if="row.status !== 'approved'"
                link
                type="success"
                @click="onAudit(row, 'approve')"
              >
                通过
              </el-button>
              <el-button
                v-if="row.status !== 'rejected'"
                link
                type="warning"
                @click="onAudit(row, 'reject')"
              >
                拒绝
              </el-button>
              <el-button v-if="auth.isAdmin" link type="danger" @click="onRemove(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <el-empty :description="emptyText" :image-size="80" />
          </template>
        </el-table>

        <div class="pager">
          <el-pagination
            background
            layout="total, prev, pager, next"
            :total="state.total"
            :current-page="state.page"
            :page-size="state.pageSize"
            @current-change="onPageChange"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { messageApi } from '../api/modules';
import { useList } from '../composables/useList';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const { state, load, onPageChange } = useList(messageApi.list, { query: { status: 'pending' } });

const statusText = (s) => ({ pending: '待审核', approved: '已通过', rejected: '已拒绝' }[s] || s);
const tagType = (s) => ({ pending: 'warning', approved: 'success', rejected: 'danger' }[s] || 'info');
const emptyText = computed(() => (state.query.status === 'pending' ? '没有待审留言，暂时清闲' : '暂无记录'));

function onTabChange() {
  state.page = 1;
  load();
}

async function onAudit(row, action) {
  const label = action === 'approve' ? '通过' : '拒绝';
  try {
    await ElMessageBox.confirm(`确认${label}「${row.nickname}」的这条留言？`, `${label}留言`, {
      confirmButtonText: label,
      cancelButtonText: '取消',
      type: action === 'approve' ? 'success' : 'warning',
    });
  } catch (e) {
    return;
  }
  await messageApi.audit(row.id, action);
  ElMessage.success(`已${label}`);
  await load();
}

async function onRemove(row) {
  try {
    await ElMessageBox.confirm('删除后不可恢复，确认删除？', '删除留言', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    });
  } catch (e) {
    return;
  }
  await messageApi.remove(row.id);
  ElMessage.success('已删除');
  await load();
}

onMounted(load);
</script>

<style scoped>
.tabs {
  padding: 8px 18px 0;
}

.tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.content {
  color: var(--ink-700);
  line-height: 1.6;
}
</style>
