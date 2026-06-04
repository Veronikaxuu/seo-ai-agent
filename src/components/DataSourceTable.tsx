import type { DataSourceListItem } from '../lib/dataSources'
import StatusBadge from './StatusBadge'

type DataSourceTableProps = {
  rows: DataSourceListItem[]
  isLoading?: boolean
  deletingId?: string | null
  onDelete?: (id: string) => void
  onViewSummary?: (row: DataSourceListItem) => void
}

function DataSourceTable({ rows, isLoading = false, deletingId = null, onDelete, onViewSummary }: DataSourceTableProps) {
  if (isLoading) {
    return (
      <div className="result-placeholder result-placeholder--purple">
        <strong>正在读取数据源</strong>
        <p>正在从 Supabase 加载 `data_sources` 表中的数据，请稍候。</p>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="result-placeholder result-placeholder--purple">
        <strong>暂无已配置数据源</strong>
        <p>保存官网网页、公司资料或行业文章后，这里会显示从 Supabase 读取到的数据源列表。</p>
      </div>
    )
  }

  return (
    <div className="data-source-table">
      <div className="data-source-table__head">
        <span>数据源名称</span>
        <span>类型</span>
        <span>关键词标签</span>
        <span>解析状态</span>
        <span>更新时间</span>
        <span>操作</span>
      </div>
      {rows.map((row) => (
        <div key={row.id} className="data-source-table__row">
          <strong>{row.name}</strong>
          <span className="table-tag table-tag--gray">{row.type}</span>
          <div className="data-source-table__keywords">
            {row.keywords.split('、').map((keyword) => (
              <span key={keyword} className="keyword-tag">
                {keyword}
              </span>
            ))}
          </div>
          <StatusBadge label={row.status} tone={row.statusTone} />
          <span>{row.updatedAt}</span>
          <div className="data-source-table__actions">
            <button
              type="button"
              className="button button--table"
              onClick={() => onViewSummary?.(row)}
              disabled={!row.summary}
            >
              查看摘要
            </button>
            <button type="button" className="button button--table">
              重新解析
            </button>
            <button
              type="button"
              className="button button--table button--danger"
              onClick={() => onDelete?.(row.id)}
              disabled={deletingId === row.id}
            >
              {deletingId === row.id ? '删除中...' : '删除'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

export default DataSourceTable
