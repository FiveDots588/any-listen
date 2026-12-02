<script lang="ts">
  import Btn from '@/components/base/Btn.svelte'
  import Input from '@/components/base/Input.svelte'
  import { showOpenDialog } from '@/shared/ipc/app'
  import { t } from '@/plugins/i18n'
  import TitleContent from './TitleContent.svelte'

  let {
    id,
    name,
    desc,
    value,
    onchange,
  }: {
    id: string
    name: string
    desc?: string
    value: string
    onchange: (value: string) => void
  } = $props()

  const handleSelectFolder = async () => {
    const result = await showOpenDialog({
      title: name,
      properties: ['openDirectory', 'createDirectory'],
    })
    if (result.canceled || !result.filePaths.length) return
    onchange(result.filePaths[0])
  }
</script>

<TitleContent {name} {desc}>
  <div class="settings-item-folder">
    <Input {id} {value} {onchange} />
    {#if import.meta.env.VITE_IS_DESKTOP}
      <Btn min onclick={handleSelectFolder}>{$t('settings.download.select_folder')}</Btn>
    {/if}
  </div>
</TitleContent>

<style lang="less">
  .settings-item-folder {
    display: flex;
    flex-flow: row nowrap;
    gap: 8px;
    align-items: center;
    margin-left: 16px;

    :global {
      input {
        width: 100%;
        max-width: 500px;
      }
    }
  }
</style>
