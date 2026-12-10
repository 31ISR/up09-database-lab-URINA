const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, client_id, title, paid, created_at FROM orders ORDER BY id',
)
const selectById = db.prepare(
    'SELECT id, client_id, title, paid, created_at FROM orders WHERE id = ?',
)
const selectParent = db.prepare('SELECT id FROM clients WHERE id = ?')

const insertOrder = db.prepare(
    'INSERT INTO orders (client_id, title) VALUES (?, ?)',
)

const updateOrder = db.prepare(
    'UPDATE orders SET title = ?, paid = ? WHERE id = ?',
)

const deleteOrder = db.prepare('DELETE FROM orders WHERE id = ?')

function parseId(value) {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

function parseTitle(raw) {
    if (typeof raw !== 'string') {
        return { error: 'Поле title обязательно и должно быть строкой' }
    }
    const title = raw.trim()
    if (title.length === 0) {
        return { error: 'Поле title не может быть пустым' }
    }
    if (title.length > 200) {
        return { error: 'Поле title не должно быть длиннее 200 символов' }
    }
    return { title }
}

function serialize(row) {
    return { ...row, paid: Boolean(row.paid) }
}

router.get('/', (req, res) => {
    res.json(selectAll.all().map(serialize))
})

router.post('/', (req, res) => {
    const clientId = parseId(req.body?.client_id)

    if (clientId === null) {
        return res.status(400).json({
            error: 'Параметр client_id должен быть положительным целым числом',
        })
    }

    if (!selectParent.get(clientId)) {
        return res
            .status(404)
            .json({ error: `Клиент с id=${clientId} не найден` })
    }

    const { title, error } = parseTitle(req.body?.title)

    if (error) {
        return res.status(400).json({ error })
    }

    const { lastInsertRowid } = insertOrder.run(clientId, title)

    res.status(201).json(serialize(selectById.get(lastInsertRowid)))
})

router.get('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)

    if (!row) {
        return res.status(404).json({ error: `Заказ с id=${id} не найден` })
    }

    res.json(serialize(row))
})

router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    const row = selectById.get(id)

    if (!row) {
        return res.status(404).json({ error: `Заказ с id=${id} не найден` })
    }

    const body = req.body ?? {}
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title')
    const hasPaid = Object.prototype.hasOwnProperty.call(body, 'paid')

    if (!hasTitle && !hasPaid) {
        return res
            .status(400)
            .json({ error: 'Передайте хотя бы одно поле: title или paid' })
    }

    if (hasPaid && typeof body.paid !== 'boolean') {
        return res
            .status(400)
            .json({ error: 'Поле paid должно быть boolean (true или false)' })
    }

    let title = row.title

    if (hasTitle) {
        const parsed = parseTitle(body.title)

        if (parsed.error) {
            return res.status(400).json({ error: parsed.error })
        }

        title = parsed.title
    }

    const paid = hasPaid ? (body.paid ? 1 : 0) : row.paid

    updateOrder.run(title, paid, id)

    res.json(serialize(selectById.get(id)))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res.status(400).json({
            error: 'Параметр id должен быть положительным целым числом',
        })
    }

    if (!selectById.get(id)) {
        return res.status(404).json({ error: `Заказ с id=${id} не найден` })
    }

    deleteOrder.run(id)

    res.status(204).end()
})

module.exports = router