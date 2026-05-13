import React, { useState } from 'react'
import { Button, Divider, Form, InputNumber, Select, Space, Tooltip } from 'antd'
import { ArrowDownOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import type { Load, StructureData } from '../api'
import DeleteConfirmModal from './DeleteConfirmModal'

interface LoadFormProps {
  structureData: StructureData
  loads: Load[]
  onChange: (loads: Load[]) => void
}

const LoadForm: React.FC<LoadFormProps> = ({ structureData, loads, onChange }) => {
  const [form] = Form.useForm()
  const [loadType, setLoadType] = useState<'concentrated' | 'distributed'>('concentrated')
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null)

  const beamLength = structureData.length

  const addLoad = async () => {
    const values = await form.validateFields()
    const nextLoad: Load =
      loadType === 'concentrated'
        ? {
            type: 'concentrated',
            position: values.position,
            magnitude: values.magnitude,
            label: `P=${values.magnitude}kN，x=${values.position}m`,
          }
        : {
            type: 'distributed',
            start: values.start,
            end: values.end,
            intensity: values.intensity,
            label: `q=${values.intensity}kN/m`,
          }

    onChange([...loads, nextLoad])
    form.resetFields()
  }

  const confirmDelete = () => {
    if (deleteIndex === null) return
    onChange(loads.filter((_, index) => index !== deleteIndex))
    setDeleteIndex(null)
  }

  const renderLoadSummary = (load: Load) => {
    if (load.type === 'concentrated') {
      return (
        <span>
          集中荷载 <strong>{load.magnitude} kN</strong>，作用点 <strong>{load.position} m</strong>
        </span>
      )
    }
    return (
      <span>
        均布荷载 <strong>{load.intensity} kN/m</strong>，范围 <strong>{load.start} m</strong> 到{' '}
        <strong>{load.end} m</strong>
      </span>
    )
  }

  return (
    <div>
      {loads.length > 0 && (
        <div className="load-list">
          {loads.map((load, index) => (
            <div className="load-item" key={`${load.type}-${index}`}>
              <div className="load-item__left">
                <div className={`load-item__icon ${load.type === 'concentrated' ? 'is-point' : 'is-line'}`}>
                  {load.type === 'concentrated' ? (
                    <ArrowDownOutlined />
                  ) : (
                    <span className="load-line" />
                  )}
                </div>
                <div>
                  <div className="load-item__title">{renderLoadSummary(load)}</div>
                  <div className="load-item__sub">已加入当前结构，可直接计算或删除重设</div>
                </div>
              </div>
              <Tooltip title="删除荷载">
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => setDeleteIndex(index)}
                />
              </Tooltip>
            </div>
          ))}
        </div>
      )}

      <Divider style={{ margin: '16px 0' }} />
      <div className="section-heading">添加荷载</div>

      <Form form={form} layout="vertical" size="small">
        <Form.Item label="荷载类型" style={{ marginBottom: 12 }}>
          <Select
            value={loadType}
            onChange={setLoadType}
            options={[
              { label: '集中荷载', value: 'concentrated' },
              { label: '均布荷载', value: 'distributed' },
            ]}
          />
        </Form.Item>

        {loadType === 'concentrated' ? (
          <Space direction="vertical" style={{ width: '100%' }} size={8}>
            <Form.Item
              name="position"
              label="作用位置 (m)"
              rules={[
                { required: true, message: '请输入作用位置' },
                { type: 'number', min: 0, max: beamLength, message: `位置范围为 0 ~ ${beamLength} m` },
              ]}
            >
              <InputNumber style={{ width: '100%' }} min={0} max={beamLength} step={0.1} placeholder="请输入位置" />
            </Form.Item>
            <Form.Item
              name="magnitude"
              label="荷载大小 (kN)"
              rules={[{ required: true, message: '请输入荷载大小' }]}
            >
              <InputNumber style={{ width: '100%' }} step={1} placeholder="请输入荷载大小" />
            </Form.Item>
          </Space>
        ) : (
          <Space direction="vertical" style={{ width: '100%' }} size={8}>
            <Space style={{ width: '100%' }} size={8}>
              <Form.Item
                name="start"
                label="起点 (m)"
                rules={[{ required: true, message: '请输入起点' }]}
                style={{ flex: 1 }}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={beamLength} step={0.1} />
              </Form.Item>
              <Form.Item
                name="end"
                label="终点 (m)"
                rules={[{ required: true, message: '请输入终点' }]}
                style={{ flex: 1 }}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={beamLength} step={0.1} />
              </Form.Item>
            </Space>
            <Form.Item
              name="intensity"
              label="荷载强度 (kN/m)"
              rules={[{ required: true, message: '请输入荷载强度' }]}
            >
              <InputNumber style={{ width: '100%' }} step={0.5} placeholder="请输入荷载强度" />
            </Form.Item>
          </Space>
        )}

        <Button
          type="dashed"
          block
          icon={<PlusOutlined />}
          onClick={addLoad}
          style={{ marginTop: 12 }}
        >
          添加荷载
        </Button>
      </Form>

      <DeleteConfirmModal
        open={deleteIndex !== null}
        title="删除荷载"
        subject={deleteIndex !== null ? `第 ${deleteIndex + 1} 条荷载` : ''}
        tip="删除后，这条荷载将从当前项目中移除，不会参与后续计算。"
        dangerText="删除后需要重新添加，是否确认继续？"
        confirmText="确认删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteIndex(null)}
      />
    </div>
  )
}

export default LoadForm
