import api from './api'

export async function getDashboardOverview(period = '30d') {
  const { data } = await api.get('/dashboard/overview', { params: { period } })
  return data.data
}
