import React, { useEffect, useState } from 'react'
import { Alert, Button, Divider, Form, InputNumber, Select, Space, Statistic, message } from 'antd'
import { ReloadOutlined, SaveOutlined, ThunderboltOutlined } from '@ant-design/icons'
import {
  analysisApi,
  projectsApi,
  type AnalysisResult,
  type Load,
  type Project,
  type StructureData,
} from '../api'
import LoadForm from '../components/LoadForm'
import ResultPanel from '../components/ResultPanel'
import StructureCanvas from '../components/StructureCanvas'

export type WorkspaceSection = 'overview' | 'structure' | 'loads' | 'analysis' | 'results'

interface AnalysisPageProps {
  project: Project
  section: WorkspaceSection
  onUpdate: (updated: Project) => void
}

const inertiaOptions = [
  { label: 'HN200 工字钢（2000 cm⁴）', value: 2000 },
  { label: 'HN250 工字钢（4080 cm⁴）', value: 4080 },
  { label: 'HN300 工字钢（8620 cm⁴）', value: 8620 },
  { label: 'HN350 工字钢（13600 cm⁴）', value: 13600 },
  { label: 'HN400 工字钢（23100 cm⁴）', value: 23100 },
  { label: 'HN500 工字钢（68900 cm⁴）', value: 68900 },
  { label: '自定义', value: -1 },
]

const defaultStructure: StructureData = {
  length: 6,
  elasticity_modulus: 206000,
  moment_of_inertia: 8620,
  support_type: 'simply_supported',
}

const AnalysisPage: React.FC<AnalysisPageProps> = ({ project, section, onUpdate }) => {
  const [form] = Form.useForm()
  const [loads, setLoads] = useState<Load[]>(project.loads ?? [])
  const [result, setResult] = useState<AnalysisResult | null>(project.results ?? null)
  const [structureData, setStructureData] = useState<StructureData>(project.structure_data ?? defaultStructure)
  const [customInertia, setCustomInertia] = useState(false)
  const [calculating, setCalculating] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const nextStructure = project.structure_data ?? defaultStructure
    setLoads(project.loads ?? [])
    setResult(project.results ?? null)
    setStructureData(nextStructure)
    setCustomInertia(!inertiaOptions.some((option) => option.value === nextStructure.moment_of_inertia))

    form.setFieldsValue({
      support_type: nextStructure.support_type,
      length: nextStructure.length,
      elasticity_modulus: nextStructure.elasticity_modulus,
      moment_of_inertia_select: inertiaOptions.some((option) => option.value === nextStructure.moment_of_inertia)
        ? nextStructure.moment_of_inertia
        : -1,
      moment_of_inertia_custom: nextStructure.moment_of_inertia,
    })
  }, [project.id, project.loads, project.results, project.structure_data, form])

  const readStructureFromForm = async () => {
    const values = await form.validateFields()
    const momentOfInertia =
      values.moment_of_inertia_select === -1 ? values.moment_of_inertia_custom : values.moment_of_inertia_select

    const nextStructure: StructureData = {
      support_type: values.support_type,
      length: values.length,
      elasticity_modulus: values.elasticity_modulus,
      moment_of_inertia: momentOfInertia,
    }

    setStructureData(nextStructure)
    return nextStructure
  }

  const handleCalculate = async () => {
    if (loads.length === 0) {
      message.warning('请先添加至少一条荷载')
      return
    }

    setCalculating(true)
    try {
      const nextStructure = await readStructureFromForm()
      const nextResult = await analysisApi.analyzeBeam(nextStructure, loads)
      setResult(nextResult)
      const updated = await projectsApi.update(project.id, {
        structure_data: nextStructure,
        loads,
        results: nextResult,
      })
      onUpdate(updated)
      message.success('计算完成')
    } finally {
      setCalculating(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const nextStructure = await readStructureFromForm()
      const updated = await projectsApi.update(project.id, {
        structure_data: nextStructure,
        loads,
        results: result,
      })
      onUpdate(updated)
      message.success('项目已保存')
    } finally {
      setSaving(false)
    }
  }

  const liveStructureData: StructureData = {
    ...structureData,
    support_type: (Form.useWatch('support_type', form) as StructureData['support_type']) ?? structureData.support_type,
    length: (Form.useWatch('length', form) as number) ?? structureData.length,
  }

  const renderOverview = () => (
    <div className="page-card">
      <div className="page-card__title">项目概览</div>
      <div className="page-card__subtitle">查看当前项目的基础信息、结构参数、荷载数量和计算结果状态。</div>
      <div className="overview-grid">
        <Statistic title="项目名称" value={project.name} />
        <Statistic title="结构类型" value={project.structure_type === 'cantilever' ? '悬臂梁' : '简支梁'} />
        <Statistic title="荷载数量" value={loads.length} />
        <Statistic title="结果状态" value={result ? '已有结果' : '尚未计算'} />
      </div>
      <Divider />
      <StructureCanvas structureData={liveStructureData} loads={loads} />
    </div>
  )

  const renderStructure = () => (
    <div className="page-card">
      <div className="page-card__title">结构建模</div>
      <div className="page-card__subtitle">调整梁长、支撑类型、弹性模量和截面惯性矩。</div>
      <StructureCanvas structureData={liveStructureData} loads={loads} />
      <Form
        form={form}
        layout="vertical"
        size="small"
        onValuesChange={(changed) => {
          if (changed.moment_of_inertia_select !== undefined) {
            setCustomInertia(changed.moment_of_inertia_select === -1)
          }
          if (changed.support_type !== undefined || changed.length !== undefined) {
            setStructureData((current) => ({
              ...current,
              support_type:
                (form.getFieldValue('support_type') as StructureData['support_type']) ?? current.support_type,
              length: (form.getFieldValue('length') as number) ?? current.length,
            }))
          }
        }}
      >
        <div className="form-grid">
          <Form.Item name="support_type" label="支撑类型" rules={[{ required: true, message: '请选择支撑类型' }]}>
            <Select
              options={[
                { label: '简支梁', value: 'simply_supported' },
                { label: '悬臂梁', value: 'cantilever' },
              ]}
            />
          </Form.Item>
          <Form.Item name="length" label="梁长 (m)" rules={[{ required: true, type: 'number', min: 0.1 }]}>
            <InputNumber style={{ width: '100%' }} min={0.1} max={100} step={0.5} />
          </Form.Item>
          <Form.Item
            name="elasticity_modulus"
            label="弹性模量 (MPa)"
            rules={[{ required: true, type: 'number', min: 1 }]}
          >
            <InputNumber style={{ width: '100%' }} min={1} step={1000} />
          </Form.Item>
          <Form.Item name="moment_of_inertia_select" label="截面惯性矩" rules={[{ required: true }]}>
            <Select options={inertiaOptions} />
          </Form.Item>
        </div>
        {customInertia && (
          <Form.Item
            name="moment_of_inertia_custom"
            label="自定义惯性矩 (cm⁴)"
            rules={[{ required: true, type: 'number', min: 1 }]}
          >
            <InputNumber style={{ width: '100%' }} min={1} step={100} />
          </Form.Item>
        )}
        <Space>
          <Button icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
            保存结构
          </Button>
        </Space>
      </Form>
    </div>
  )

  const renderLoads = () => (
    <div className="page-card">
      <div className="page-card__title">荷载输入</div>
      <div className="page-card__subtitle">添加集中荷载和均布荷载，所有荷载均直接写入项目数据库。</div>
      <LoadForm structureData={liveStructureData} loads={loads} onChange={setLoads} />
      <Divider />
      <Space>
        <Button icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
          保存荷载
        </Button>
      </Space>
    </div>
  )

  const renderAnalysis = () => (
    <div className="page-card">
      <div className="page-card__title">受力分析</div>
      <div className="page-card__subtitle">点击计算后，将调用后端真实计算接口并自动写回项目结果。</div>
      <div className="analysis-metrics">
        <Statistic title="最大弯矩" value={result?.max_moment ?? 0} precision={2} suffix="kN·m" />
        <Statistic title="最大剪力" value={result?.max_shear ?? 0} precision={2} suffix="kN" />
        <Statistic title="最大挠度" value={result?.max_deflection ?? 0} precision={2} suffix="mm" />
      </div>
      {result?.warnings?.length ? (
        <Alert
          type="warning"
          showIcon
          message={result.warnings[0]}
          description={result.warnings.length > 1 ? '还有更多告警，请切换到“结果展示”查看完整内容。' : undefined}
        />
      ) : (
        <Alert type="success" showIcon message="当前结构参数与荷载组合未触发安全告警。" />
      )}
      <Divider />
      <Space>
        <Button
          type="primary"
          icon={calculating ? <ReloadOutlined spin /> : <ThunderboltOutlined />}
          onClick={handleCalculate}
          loading={calculating}
        >
          {calculating ? '计算中' : '开始计算'}
        </Button>
        <Button icon={<SaveOutlined />} onClick={handleSave} loading={saving}>
          保存结果
        </Button>
      </Space>
    </div>
  )

  const renderResults = () => (
    <div className="page-card">
      <div className="page-card__title">结果展示</div>
      <div className="page-card__subtitle">查看剪力图、弯矩图、挠度图以及支座反力。</div>
      <ResultPanel result={result} loading={calculating} />
    </div>
  )

  return (
    <div className="content-scroll">
      {section === 'overview' && renderOverview()}
      {section === 'structure' && renderStructure()}
      {section === 'loads' && renderLoads()}
      {section === 'analysis' && renderAnalysis()}
      {section === 'results' && renderResults()}
    </div>
  )
}

export default AnalysisPage
