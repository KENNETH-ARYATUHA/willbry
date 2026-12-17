import {
  BarChart3,
  Bot,
  FileText,
  FolderOpen,
  Image,
  Inbox,
  Package,
  Settings,
  ShoppingBag,
  Sprout,
  Tag,
  Users,
} from 'lucide-react'

export const adminNavItems = [
  { label: 'Dashboard', href: '/admin', icon: BarChart3 },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
  { label: 'Inquiries', href: '/admin/inquiries', icon: Inbox },
  { label: 'Blog', href: '/admin/blog', icon: FileText },
  { label: 'Products', href: '/admin/products', icon: Package },
  { label: 'Gallery', href: '/admin/gallery', icon: Image },
  { label: 'Resources', href: '/admin/resources', icon: FolderOpen },
  { label: 'Farmers', href: '/admin/farmers', icon: Sprout },
  { label: 'Prices', href: '/admin/prices', icon: Tag },
  { label: 'AI Config', href: '/admin/ai-config', icon: Bot },
  { label: 'Analytics', href: '/admin/analytics', icon: Settings },
]