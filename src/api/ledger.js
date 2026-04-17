import request from '@/utils/request'

export const getLedgers = () => {
    return request.get('/ledger/list')
}

export const getDefaultLedger = () => {
    return request.get('/ledger/default')
}

export const saveLedger = (data) => {
    return request.post('/ledger/save', data)
}

export const setDefaultLedger = (id) => {
    return request.post(`/ledger/default/${id}`)
}

export const deleteLedger = (id) => {
    return request.delete(`/ledger/${id}`)
}
