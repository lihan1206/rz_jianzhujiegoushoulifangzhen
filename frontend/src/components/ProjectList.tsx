import React, { useEffect, useState } from 'react'
import { Button, Form, Input, Modal, Select, Spin, Tag, Tooltip, message } from 'antd'
import {
  PlusOutlined,
  ReloadOutlined,
  FolderOpenOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import DeleteConfirmModal from './DeleteConfirmModal'
import { projectsApi, type Project } from '../api'

interface ProjectListProps {
  activeId: number | null
  onSelect: (project: Project) => void
  onRefresh?: () => void
}

const structureLabelMap: Record<string, string> = {
  simply_supported: '简支梁',
  cantilever: '悬臂梁',
}

const structureDefaults = {
  simply_supported: {
    length: 6,
    elasticity_modulus: 206000,
    moment_of_inertia: 23100,
    support_type: 'simply_supported' as const,
  },
  cantilever: {
    length: 4,
    elasticity_modulus: 206000,
    moment_of_inertia: 8620,
    support_type: 'cantilever' as const,
  },
}

const ProjectList: React.FC<ProjectListProps> = ({ activeId, onSelect, onRefresh }) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [form] = Form.useForm()

  const loadProjects = async () => {
    setLoading(true)
    try {
      const data = await projectsApi.list()
      setProjects(data)
      if (!activeId && data.length > 0) {
        onSelect(data[0])
      }
    } catch {
      message.error('项目列表加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [])

  const handleCreate = async () => {
    const values = await form.validateFields()
    setCreating(true)
    try {
      const preset = structureDefaults[values.structure_type as keyof typeof structureDefaults]
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || '',
        structure_type: values.structure_type,
        structure_data: preset,
        loads: [],
      }
      const project = await projectsApi.create(payload)
      setProjects((current) => [project, ...current])
      setCreateOpen(false)
      form.resetFields()
      onSelect(project)
      message.success('项目创建成功')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await projectsApi.delete(deleteTarget.id)
      setProjects((current) => current.filter((item) => item.id !== deleteTarget.id))
      if (activeId === deleteTarget.id) {
        onRefresh?.()
      }
      setDeleteTarget(null)
      message.success('项目已删除')
    } finally {
      setDeleteLoading(false)
    }
  }

  const formatDate = (value: string) => {
    const date = new Date(value)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate()
    ).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
      2,
      '0'
    )}`
  }

  return (
    <>
      <div className="sidebar-header">
        <div>
          <div className="sidebar-title">项目列表</div>
          <div className="sidebar-subtitle">从数据库加载和保存结构分析工程</div>
        </div>
        <div className="sidebar-actions">
          <Tooltip title="刷新列表">
            <Button icon={<ReloadOutlined spin={loading} />} onClick={loadProjects} />
          </Tooltip>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            新建
          </Button>
        </div>
      </div>

      <div className="sidebar-list">
        {loading && projects.length === 0 ? (
          <div className="sidebar-loading">
            <Spin />
          </div>
        ) : projects.length === 0 ? (
          <div className="sidebar-empty">
            <FolderOpenOutlined />
            <div className="sidebar-empty__title">暂无项目</div>
            <div className="sidebar-empty__desc">点击“新建”创建一个结构分析工程，或等待数据库中的示例工程加载。</div>
          </div>
        ) : (
          projects.map((project) => (
            <div
              key={project.id}
              className={`project-card ${activeId === project.id ? 'is-active' : ''}`}
              onClick={() => onSelect(project)}
            >
              <div className="project-card__top">
                <div className="project-card__name">{project.name}</div>
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={(event) => {
                    event.stopPropagation()
                    setDeleteTarget(project)
                  }}
                />
              </div>
              <div className="project-card__desc">{project.description || '暂无项目说明'}</div>
              <div className="project-card__meta">
                <Tag color={project.structure_type === 'cantilever' ? 'cyan' : 'blue'}>
                  {structureLabelMap[project.structure_type] ?? '结构工程'}
                </Tag>
                <span>更新时间 {formatDate(project.updated_at)}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        title="新建分析项目"
        open={createOpen}
        onCancel={() => {
          setCreateOpen(false)
          form.resetFields()
        }}
        onOk={handleCreate}
        confirmLoading={creating}
        okText="创建项目"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="项目名称"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="例如：教学楼主梁分析" maxLength={80} />
          </Form.Item>
          <Form.Item name="description" label="项目说明">
            <Input.TextArea placeholder="请输入结构用途、跨度、材料等说明" rows={3} maxLength={200} />
          </Form.Item>
          <Form.Item
            name="structure_type"
            label="结构类型"
            initialValue="simply_supported"
            rules={[{ required: true, message: '请选择结构类型' }]}
          >
            <Select
              options={[
                { label: '简支梁', value: 'simply_supported' },
                { label: '悬臂梁', value: 'cantilever' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title="删除项目"
        subject={deleteTarget ? deleteTarget.name : ''}
        tip="删除后，该项目的结构数据、荷载数据和计算结果都将被清除。"
        dangerText="该操作不可撤销，请确认是否继续。"
        confirmText="确认删除"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  )
}

export default ProjectList
