import getSupabaseClient from './supabaseClient'

export type DashboardStats = {
  dataSourceCount: number
  generatedArticleCount: number
  monthlyTaskCount: number
  pendingOptimizationCount: number
}

async function safeCountQuery(
  tableName: 'data_sources' | 'generated_articles' | 'article_drafts',
  configure?: (query: any) => any,
): Promise<number> {
  try {
    const supabase = getSupabaseClient()
    const baseQuery = supabase.from(tableName).select('*', { count: 'exact', head: true })
    const query = configure ? configure(baseQuery) : baseQuery
    const { count, error } = await query

    if (error) {
      console.warn(`[dashboardStats] Failed to count ${tableName}:`, error.message)
      return 0
    }

    return count ?? 0
  } catch (error) {
    console.warn(`[dashboardStats] Failed to query ${tableName}:`, error)
    return 0
  }
}

function getCurrentMonthRange() {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  return {
    monthStart: monthStart.toISOString(),
    nextMonthStart: nextMonthStart.toISOString(),
  }
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { monthStart, nextMonthStart } = getCurrentMonthRange()

  const [dataSourceCount, generatedArticleCount, monthlyGeneratedArticleCount, monthlyDraftCount, pendingOptimizationCount] =
    await Promise.all([
      safeCountQuery('data_sources'),
      safeCountQuery('generated_articles'),
      safeCountQuery('generated_articles', (query) => query.gte('created_at', monthStart).lt('created_at', nextMonthStart)),
      safeCountQuery('article_drafts', (query) => query.gte('created_at', monthStart).lt('created_at', nextMonthStart)),
      safeCountQuery('article_drafts'),
    ])

  return {
    dataSourceCount,
    generatedArticleCount,
    monthlyTaskCount: monthlyGeneratedArticleCount + monthlyDraftCount,
    pendingOptimizationCount,
  }
}
