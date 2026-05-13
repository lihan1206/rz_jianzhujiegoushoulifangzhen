import React from 'react'
import { Button, Modal } from 'antd'
import { DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons'

interface DeleteConfirmModalProps {
  open: boolean
  title: string
  subject: string
  tip: string
  dangerText: string
  confirmText?: string
  cancelText?: string
  loading?: boolean
  onConfirm: () => Promise<void> | void
  onCancel: () => void
}

const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  open,
  title,
  subject,
  tip,
  dangerText,
  confirmText = '确认删除',
  cancelText = '取消',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      open={open}
      title={null}
      closable={false}
      footer={null}
      centered
      destroyOnClose
      maskStyle={{ backdropFilter: 'blur(6px)' }}
      width={460}
      onCancel={onCancel}
    >
      <div className="delete-modal">
        <div className="delete-modal__icon">
          <ExclamationCircleOutlined />
        </div>
        <div className="delete-modal__title">{title}</div>
        <div className="delete-modal__subject">{subject}</div>
        <div className="delete-modal__tip">{tip}</div>
        <div className="delete-modal__danger">
          <DeleteOutlined />
          <span>{dangerText}</span>
        </div>
        <div className="delete-modal__actions">
          <Button onClick={onCancel} block>
            {cancelText}
          </Button>
          <Button danger type="primary" loading={loading} onClick={onConfirm} block>
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default DeleteConfirmModal
