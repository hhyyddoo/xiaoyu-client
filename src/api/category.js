import request, { BASE_URL, TOKEN_KEY } from '@/utils/request'

let capabilityPromise = null

const hasPathMethod = (paths, path, method) => {
  return Boolean(paths && paths[path] && paths[path][method])
}

const getApiPaths = () => {
  return new Promise((resolve) => {
    const token = uni.getStorageSync(TOKEN_KEY) || ''
    const header = {}
    if (token) {
      header[TOKEN_KEY] = token
    }
    uni.request({
      url: `${BASE_URL}/v3/api-docs`,
      method: 'GET',
      header,
      success: (res) => {
        const paths = res?.data?.paths
        resolve(paths && typeof paths === 'object' ? paths : null)
      },
      fail: () => {
        resolve(null)
      }
    })
  })
}

const getCategoryCapability = async () => {
  if (!capabilityPromise) {
    capabilityPromise = (async () => {
      const paths = await getApiPaths()
      if (!paths) {
        return null
      }
      const canSave =
        hasPathMethod(paths, '/category/save', 'post') ||
        hasPathMethod(paths, '/category', 'post') ||
        hasPathMethod(paths, '/category/add', 'post') ||
        hasPathMethod(paths, '/category/update', 'post')
      const canDelete =
        hasPathMethod(paths, '/category/{id}', 'delete') ||
        hasPathMethod(paths, '/category/delete/{id}', 'delete')
      return {
        canSave,
        canDelete
      }
    })()
  }
  return capabilityPromise
}

const saveWithFallback = async (data, urls) => {
  let lastError = null
  for (const url of urls) {
    try {
      return await request.post(url, data)
    } catch (error) {
      lastError = error
      const msg = String(error?.msg || '')
      if (!msg.includes('No static resource')) {
        throw error
      }
    }
  }
  throw lastError
}

const deleteWithFallback = async (id, urls) => {
  let lastError = null
  for (const url of urls) {
    try {
      return await request.delete(url)
    } catch (error) {
      lastError = error
      const msg = String(error?.msg || '')
      if (!msg.includes('No static resource')) {
        throw error
      }
    }
  }
  throw lastError
}

export const getCategoryList = (type) => {
  let url = '/category/list'
  if (type) {
    url += `?type=${type}`
  }
  return request.get(url)
}

export const saveCategory = async (data) => {
  const capability = await getCategoryCapability()
  if (capability && !capability.canSave) {
    throw {
      code: 501,
      msg: '当前后端未部署分类新增/编辑接口，请先更新后端服务'
    }
  }

  const isUpdate = Boolean(data?.id)
  const fallbackUrls = isUpdate
    ? ['/category/save', '/category/update', '/category']
    : ['/category/save', '/category/add', '/category']
  return saveWithFallback(data, fallbackUrls)
}

export const deleteCategory = async (id) => {
  const capability = await getCategoryCapability()
  if (capability && !capability.canDelete) {
    throw {
      code: 501,
      msg: '当前后端未部署分类删除接口，请先更新后端服务'
    }
  }

  return deleteWithFallback(id, [`/category/${id}`, `/category/delete/${id}`])
}
