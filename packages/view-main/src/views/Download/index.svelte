<script lang="ts">
  import { sizeFormate } from '@/shared'
  import { t } from '@/plugins/i18n'
  import Btn from '@/components/base/Btn.svelte'
  import Empty from '@/components/material/Empty.svelte'
  import { openDirInExplorer } from '@/shared/ipc/app'
  import { showNotify } from '@/components/apis/notify'
  import { useDownloadList } from '@/modules/download/reactive.svelte'
  import { clearList, pauseTasks, removeTasks, retryTasks, startTasks } from '@/modules/download/store/actions'

  const downloadList = useDownloadList()
  let list = $derived(downloadList.val)

  const handleClear = async () => {
    await clearList()
  }

  const openFile = (item: AnyListen.Download.ListItem) => {
    if (!item.metadata.filePath) return
    void openDirInExplorer(item.metadata.filePath).catch((err: Error) => {
      showNotify(err.message)
    })
  }

  const isActive = (item: AnyListen.Download.ListItem) => item.status === 'run' || item.status === 'waiting'

  const runAction = (action: Promise<unknown>) => {
    action.catch((err: Error) => {
      showNotify(err.message)
    })
  }
</script>

<div class="view-container container">
  <header class="header">
    <h2>{$t('download')}</h2>
    <div class="actions">
      <Btn min disabled={!list.length} onclick={handleClear}>{$t('download_clear')}</Btn>
    </div>
  </header>
  <div class="list">
    {#each list as item (item.id)}
      <div class="item">
        <div class="info">
          <div class="name" title={item.metadata.musicInfo.name}>{item.metadata.musicInfo.name}</div>
          <div class="singer" title={item.metadata.musicInfo.singer}>{item.metadata.musicInfo.singer}</div>
        </div>
        <div class="progress-area">
          {#if item.status === 'completed'}
            <div class="status completed">{$t('download_status_completed')}</div>
          {:else if item.status === 'error'}
            <div class="status error" title={item.statusText}>{item.statusText}</div>
          {:else}
            <div class="progress-bar">
              <div class="progress-inner" style={`width:${Math.max(0, item.progress)}%`}></div>
            </div>
            <div class="meta">
              <span>{Math.max(0, item.progress)}%</span>
              {#if isActive(item) && item.total}
                <span>{sizeFormate(item.downloaded)}/{sizeFormate(item.total)}</span>
              {/if}
              {#if item.status === 'run' && item.speed}
                <span>{item.speed}/s</span>
              {:else}
                <span>{item.statusText}</span>
              {/if}
            </div>
          {/if}
        </div>
        <div class="ops">
          {#if isActive(item)}
            <Btn min onclick={() => runAction(pauseTasks([item.id]))}>{$t('download_pause')}</Btn>
          {:else if item.status === 'pause'}
            <Btn min onclick={() => runAction(startTasks([item.id]))}>{$t('download_resume')}</Btn>
          {:else if item.status === 'error'}
            <Btn min onclick={() => runAction(retryTasks([item.id]))}>{$t('download_retry')}</Btn>
          {:else if import.meta.env.VITE_IS_DESKTOP}
            <Btn min onclick={() => openFile(item)}>{$t('download_open_folder')}</Btn>
          {/if}
          <Btn min onclick={() => runAction(removeTasks([item.id]))}>{$t('download_remove')}</Btn>
        </div>
      </div>
    {:else}
      <Empty />
    {/each}
  </div>
</div>

<style lang="less">
  .container {
    display: flex;
    flex-flow: column nowrap;
    padding: 0 15px;
  }
  .header {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;
    height: 50px;
    h2 {
      font-size: 18px;
      color: var(--color-font);
    }
  }
  .list {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    gap: 8px;
    min-height: 0;
    padding-bottom: 10px;
    overflow-y: auto;
  }
  .item {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 15px;
    align-items: center;
    padding: 10px 15px;
    background-color: var(--color-primary-light-400-alpha-700);
    border-radius: @radius-border;
  }
  .info {
    flex: none;
    width: 28%;
    min-width: 0;
  }
  .name {
    overflow: hidden;
    font-size: 14px;
    color: var(--color-font);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .singer {
    overflow: hidden;
    margin-top: 3px;
    font-size: 12px;
    color: var(--color-font-label);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .progress-area {
    display: flex;
    flex: auto;
    flex-flow: column nowrap;
    gap: 4px;
    min-width: 0;
  }
  .progress-bar {
    height: 6px;
    overflow: hidden;
    background-color: var(--color-primary-light-300-alpha-600);
    border-radius: 3px;
  }
  .progress-inner {
    height: 100%;
    background-color: var(--color-button-background);
    border-radius: 3px;
    transition: width 0.3s ease;
  }
  .meta {
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    font-size: 12px;
    color: var(--color-font-label);
  }
  .status {
    font-size: 13px;
    &.completed {
      color: var(--color-font-success, #52c41a);
    }
    &.error {
      overflow: hidden;
      color: var(--color-font-error);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  .ops {
    display: flex;
    flex: none;
    gap: 6px;
    align-items: center;
  }
</style>
