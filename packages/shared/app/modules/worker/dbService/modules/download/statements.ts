import { dbPrepare } from '../../db'

/**
 * 创建下载列表查询语句
 * @returns 查询语句
 */
export const createQueryStatement = () => {
  return dbPrepare<[], AnyListen.DBService.DownloadMusicInfo>(`
    SELECT
      "id",
      "is_complate" AS "isCompleted",
      "status",
      "status_text" AS "statusText",
      "progress_downloaded",
      "progress_total",
      "url",
      "quality",
      "ext",
      "file_name" AS "fileName",
      "file_path" AS "filePath",
      "music_info" AS "musicInfo",
      "position"
    FROM download_list
    ORDER BY "position" ASC
  `)
}

/**
 * 创建下载记录插入语句
 * @returns 插入语句
 */
export const createInsertStatement = () => {
  return dbPrepare<AnyListen.DBService.DownloadMusicInfo>(`
    INSERT INTO "main"."download_list" ("id", "is_complate", "status", "status_text", "progress_downloaded", "progress_total", "url", "quality", "ext", "file_name", "file_path", "music_info", "position")
    VALUES (@id, @isCompleted, @status, @statusText, @progress_downloaded, @progress_total, @url, @quality, @ext, @fileName, @filePath, @musicInfo, @position)`)
}

/**
 * 创建下载记录清空语句
 * @returns 清空语句
 */
export const createClearStatement = () => {
  return dbPrepare(`
    DELETE FROM "main"."download_list"
  `)
}

/**
 * 创建下载记录删除语句
 * @returns 删除语句
 */
export const createDeleteStatement = () => {
  return dbPrepare<[string]>(`
    DELETE FROM "main"."download_list"
    WHERE "id"=?
  `)
}

/**
 * 创建下载记录更新语句
 * @returns 更新语句
 */
export const createUpdateStatement = () => {
  return dbPrepare<AnyListen.DBService.DownloadMusicInfo>(`
    UPDATE "main"."download_list"
    SET "is_complate"=@isCompleted, "status"=@status, "status_text"=@statusText, "progress_downloaded"=@progress_downloaded, "progress_total"=@progress_total, "url"=@url, "quality"=@quality, "ext"=@ext, "file_name"=@fileName, "file_path"=@filePath
    WHERE "id"=@id`)
}

/**
 * 创建下载记录顺序更新语句
 * @returns 更新语句
 */
export const createUpdatePositionStatement = () => {
  return dbPrepare<{ id: string; position: number }>(`
    UPDATE "main"."download_list"
    SET "position"=@position
    WHERE "id"=@id`)
}
