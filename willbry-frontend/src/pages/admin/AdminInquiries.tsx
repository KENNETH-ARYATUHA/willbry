import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Mail, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Sidebar from '../../components/layout/Sidebar'
import { adminNavItems } from '../../components/layout/adminNav'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { listInquiries, markInquiryRead, deleteInquiry } from '../../services/admin.service'
import type { UpdateInquiryDto } from '../../services/admin.service'

interface Inquiry {
  id: string
  name: string
  email: string
  subject: string
  message: string
  read: boolean
  replied: boolean
  created_at: string
}

const formatDate = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString()
}

export default function AdminInquiries() {
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data: inquiries = [], isLoading, isError } = useQuery({
    queryKey: ['admin-inquiries'],
    queryFn: listInquiries,
    refetchInterval: 30000,
    select: (raw) => (Array.isArray(raw) ? raw : []) as Inquiry[],
  })

  const selected = inquiries.find((i) => i.id === selectedId) ?? inquiries[0] ?? null
  const unread = inquiries.filter((i) => !i.read).length

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateInquiryDto }) => markInquiryRead(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-inquiries'] }),
    onError: () => toast.error('Could not update the message'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInquiry(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-inquiries'] })
      toast.success('Message deleted')
      setSelectedId(null)
    },
    onError: () => toast.error('Could not delete the message'),
  })

  const openInquiry = (inquiry: Inquiry) => {
    setSelectedId(inquiry.id)
    if (!inquiry.read) updateMutation.mutate({ id: inquiry.id, dto: { read: true } })
  }

  return (
    <main className="flex min-h-screen bg-willbry-light">
      <div className="hidden lg:block">
        <Sidebar items={adminNavItems} title="Admin Panel" />
      </div>

      <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-willbry-teal">
              Inquiries
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-willbry-green-900">
              Contact and partnership messages
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">
              {inquiries.length} message{inquiries.length === 1 ? '' : 's'}, {unread} unread.
              Messages from the website contact form appear here.
            </p>
          </div>

          {isLoading ? (
            <p className="text-sm text-gray-500">Loading messages...</p>
          ) : isError ? (
            <p className="text-sm text-red-600">Could not load messages. Please refresh the page.</p>
          ) : inquiries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-willbry-green-200 bg-white p-12 text-center">
              <p className="font-black text-willbry-green-900">No messages yet.</p>
              <p className="mt-2 text-sm text-gray-500">
                New messages from the contact form will show up here.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
              <div className="max-h-[70vh] overflow-y-auto rounded-[2rem] bg-white p-4 shadow-card">
                <div className="space-y-3">
                  {inquiries.map((inquiry) => (
                    <button
                      key={inquiry.id}
                      onClick={() => openInquiry(inquiry)}
                      className={[
                        'w-full rounded-2xl border p-4 text-left transition-all hover:bg-willbry-light',
                        selected && selected.id === inquiry.id
                          ? 'border-willbry-green-500 bg-willbry-green-50'
                          : 'border-willbry-green-100',
                      ].join(' ')}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-black text-willbry-green-900">{inquiry.name}</p>
                        <Badge variant={inquiry.read ? 'green' : 'yellow'} size="sm" dot>
                          {inquiry.read ? 'read' : 'new'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-gray-600">{inquiry.subject}</p>
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-500">
                        {inquiry.message}
                      </p>
                      <p className="mt-2 text-[11px] text-gray-400">{formatDate(inquiry.created_at)}</p>
                    </button>
                  ))}
                </div>
              </div>

              {selected && (
                <article className="rounded-[2rem] bg-white p-6 shadow-card sm:p-8">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <p className="break-all text-sm font-bold text-willbry-teal">{selected.email}</p>
                      <h2 className="mt-2 text-2xl font-black text-willbry-green-900">
                        {selected.subject}
                      </h2>
                      <p className="mt-1 text-sm text-gray-500">
                        From {selected.name} - {formatDate(selected.created_at)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant={selected.read ? 'green' : 'yellow'} dot>
                        {selected.read ? 'Read' : 'New'}
                      </Badge>
                      {selected.replied && <Badge variant="green">Replied</Badge>}
                    </div>
                  </div>

                  <div className="mt-8 whitespace-pre-wrap break-words rounded-3xl bg-willbry-light p-6 text-sm leading-7 text-gray-700">
                    {selected.message}
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <a
                      href={
                        'mailto:' +
                        selected.email +
                        '?subject=' +
                        encodeURIComponent('Re: ' + selected.subject)
                      }
                    >
                      <Button leftIcon={<Mail size={16} />}>Reply by email</Button>
                    </a>
                    <Button
                      variant="secondary"
                      leftIcon={<CheckCircle2 size={16} />}
                      onClick={() =>
                        updateMutation.mutate({
                          id: selected.id,
                          dto: { replied: !selected.replied },
                        })
                      }
                      disabled={updateMutation.isPending}
                    >
                      {selected.replied ? 'Mark as not replied' : 'Mark as replied'}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        updateMutation.mutate({ id: selected.id, dto: { read: !selected.read } })
                      }
                      disabled={updateMutation.isPending}
                    >
                      {selected.read ? 'Mark as unread' : 'Mark as read'}
                    </Button>
                    <Button
                      variant="danger"
                      leftIcon={<Trash2 size={16} />}
                      onClick={() => {
                        if (window.confirm('Delete this message permanently?')) {
                          deleteMutation.mutate(selected.id)
                        }
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      Delete
                    </Button>
                  </div>
                </article>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}