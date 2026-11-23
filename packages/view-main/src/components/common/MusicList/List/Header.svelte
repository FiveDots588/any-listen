<script lang="ts">
  import Checkbox from '@/components/base/Checkbox.svelte'
  import Btn from '@/components/base/Btn.svelte'
  import { t } from '@/plugins/i18n'
  let {
    multimode,
    picwidth,
    selectall,
    onselectall,
    disabledselect,
    downloadable = false,
    selectedcount = 0,
    ondownload,
  }: {
    multimode: boolean
    selectall: boolean
    picwidth: number
    disabledselect?: boolean
    downloadable?: boolean
    selectedcount?: number
    onselectall: (all: boolean) => void
    ondownload?: () => void
  } = $props()
  // console.log(params)
</script>

<div class="header">
  <div class="num" style={`width:${picwidth}px;`}>
    {#if multimode}
      <Checkbox
        arialabel={$t('select_all')}
        checked={selectall}
        id="music_list_select_all_checkbox"
        disabled={disabledselect}
        onchange={() => {
          onselectall(!selectall)
        }}
      />
    {:else}
      #
    {/if}
  </div>
  <span style="flex: auto;">{$t('music_name')}</span>
  {#if multimode && downloadable && selectedcount > 0 && ondownload}
    <Btn min onclick={ondownload}>{$t('user_list_music_menu__download')}({selectedcount})</Btn>
  {/if}
  <span style="width: 22%;">{$t('music_singer')}</span>
  <span style="width: 22%;">{$t('music_album')}</span>
  <span style="width: 9%;">{$t('music_time')}</span>
</div>

<style lang="less">
  .header {
    display: flex;
    flex: none;
    flex-flow: row nowrap;
    gap: 10px;
    align-items: center;
    height: 36px;
    padding: 0 12px;
    // border-bottom: 1px solid var(--color-border);
    font-size: 12px;
    color: var(--color-font-label);

    :global(.checkbox) {
      font-size: 14px;
    }
  }
  .num {
    .nobreak();
    .center();

    display: flex;
    align-items: center;
    justify-content: center;
    // color: var(--color-font-label);
  }
</style>
