import React, { useRef } from 'react'
import { Alert, Button, Divider, Table, Tag } from 'antd'
import { CheckCircleOutlined, DownloadOutlined, WarningOutlined } from '@ant-design/icons'
import html2canvas from 'html2canvas'
import ForceChart from './ForceChart'
import type { AnalysisResult } from '../api'

interface ResultPanelProps {
  result: AnalysisResult | null
  loading: boolean
}

const ResultPanel: React.FC<ResultPanelProps> = ({ result, loading }) => {
  const panelRef = useRef<HTMLDivElement>(null)

  const handleExport = async () => {
    if (!panelRef.current) return
    const canvas = await html2canvas(panelRef.current, {
      backgroundColor: '#f8fafc',
      scale: 2,
      useCORS: true,
    })
    const link = document.createElement('a')
    link.download = `结构分析结果_${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  if (loading) {
    return (
      <div className="result-loading">
        {[1, 2, 3].map((item) => (
          <div key={item} className="skeleton-block" />
        ))}
      </div>
    )
  }

  if (!result) {
    return (
      <div className="result-empty">
        <div className="result-empty__icon">📈</div>
        <div className="result-empty__title">等待计算结果</div>
        <div className="result-empty__desc">先在左侧完成结构参数与荷载配置，再点击“开始计算”查看剪力、弯矩和变形结果。</div>
      </div>
    )
  }

  const reactionColumns = [
    {
      title: '支座名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '反力值',
      dataIndex: 'value',
      key: 'value',
      render: (value: number, row: { unit: string }) => (
        <span>
          {value.toFixed(3)} <span className="muted-text">{row.unit}</span>
        </span>
      ),
    },
  ]

  return (
    <div ref={panelRef} className="result-panel fade-in">
      {result.warnings.length > 0 ? (
        <div className="result-alerts">
          {result.warnings.map((warning) => (
            <Alert key={warning} message={warning} type="warning" showIcon icon={<WarningOutlined />} />
          ))}
        </div>
      ) : (
        <Alert
          message="结构状态正常，当前结果未超过挠度控制值。"
          type="success"
          showIcon
          icon={<CheckCircleOutlined />}
        />
      )}

      <div className="section-heading">关键指标</div>
      <div className="result-stats">
        <div className="stat-card">
          <div className="stat-card__label">最大弯矩</div>
          <div className="stat-card__value is-moment">{result.max_moment.toFixed(2)}</div>
          <div className="stat-card__unit">kN·m</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">最大剪力</div>
          <div className="stat-card__value is-shear">{result.max_shear.toFixed(2)}</div>
          <div className="stat-card__unit">kN</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">最大挠度</div>
          <div className="stat-card__value is-deflection">{result.max_deflection.toFixed(2)}</div>
          <div className="stat-card__unit">mm</div>
        </div>
      </div>

      <div className="section-heading">支座反力</div>
      <Table
        dataSource={result.support_reactions.map((item, index) => ({ ...item, key: index }))}
        columns={reactionColumns}
        pagination={false}
        size="small"
      />

      <Divider />

      <div className="chart-container">
        <div className="chart-title">
          <span className="chart-title__dot is-shear" />
          剪力图 Q(x)
          <Tag color="blue" style={{ marginLeft: 'auto' }}>
            kN
          </Tag>
        </div>
        <ForceChart points={result.diagram_points} type="shear" height={160} />
      </div>

      <div className="chart-container">
        <div className="chart-title">
          <span className="chart-title__dot is-moment" />
          弯矩图 M(x)
          <Tag color="cyan" style={{ marginLeft: 'auto' }}>
            kN·m
          </Tag>
        </div>
        <ForceChart points={result.diagram_points} type="moment" height={160} />
      </div>

      <div className="chart-container">
        <div className="chart-title">
          <span className="chart-title__dot is-deflection" />
          挠度图 w(x)
          <Tag color="gold" style={{ marginLeft: 'auto' }}>
            mm
          </Tag>
        </div>
        <ForceChart points={result.diagram_points} type="deflection" height={160} />
      </div>

      <Button type="primary" icon={<DownloadOutlined />} block onClick={handleExport}>
        导出结果图片
      </Button>
    </div>
  )
}

export default ResultPanel
