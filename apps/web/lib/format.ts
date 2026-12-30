export const entityTypeLabels: Record<string, string> = {
  product: "产品",
  supplier: "供应商",
  market: "市场",
  icp: "ICP",
  organization: "客户组织",
  contact: "联系人",
  opportunity: "询盘 / 商机",
  quote: "报价",
  sample: "样品",
  order: "订单",
  knowledge: "知识",
  case: "案例",
  decision: "决策",
  relationship: "关系",
  artifact: "产物"
};

export const statusLabels: Record<string, string> = {
  new: "新建",
  draft: "草稿",
  researching: "研究中",
  researched: "已研究",
  qualified: "已确认",
  unqualified: "不匹配",
  contacted: "已触达",
  replied: "已回复",
  quoted: "已报价",
  sampling: "打样中",
  ordered: "已下单",
  inactive: "不活跃",
  archived: "已归档",
  pending: "待审批",
  approved: "已批准",
  rejected: "已拒绝",
  cancelled: "已取消",
  todo: "待办",
  in_progress: "进行中",
  waiting: "等待中",
  blocked: "阻塞",
  done: "已完成",
  needs_review: "待审阅",
  active: "进行中"
};

export function formatShort(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

export function humanStatus(status: string): string {
  return statusLabels[status] ?? status;
}

export function humanEntityType(type: string): string {
  return entityTypeLabels[type] ?? type;
}

export function statusTone(status: string): "green" | "amber" | "red" | "blue" | "" {
  if (["approved", "done", "qualified", "researched", "replied", "ordered"].includes(status)) return "green";
  if (["pending", "needs_review", "in_progress", "draft", "sampling", "quoted"].includes(status)) return "amber";
  if (["rejected", "blocked", "unqualified", "inactive"].includes(status)) return "red";
  if (["new", "todo", "researching", "contacted"].includes(status)) return "blue";
  return "";
}
