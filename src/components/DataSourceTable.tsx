import type { DataSourceRecord } from '../data/mockData'
import StatusBadge from './StatusBadge'

type DataSourceTableProps = {
  rows: DataSourceRecord[]
}

function DataSourceTable({ rows }: DataSourceTableProps) {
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
            <button type="button" className="button button--table">
              查看摘要
            </button>
            <button type="button" className="button button--table">
              重新解析
            </button>
            <button type="button" className="button button--table button--danger">
              删除
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

export default DataSourceTable
