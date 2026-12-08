import axios from 'axios'

/**
 * 统一请求封装（参考 TBASWWebVue utils/request.js 的结构）
 * 当前为占位实现，未来接后端时补充鉴权、错误码处理等
 */
const request = axios.create({
    baseURL: '/api',
    timeout: 15000
})

request.interceptors.request.use(
    config => config,
    error => Promise.reject(error)
)

request.interceptors.response.use(
    response => response.data,
    error => Promise.reject(error)
)

export default request
