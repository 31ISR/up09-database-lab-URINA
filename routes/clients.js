const express = require('express')
const db = require('../db')

const router = express.Router()

const selectAll = db.prepare(
    'SELECT id, title, created_at FROM clients ORDER BY id',
)

const selectById = db.prepare(
    'SELECT id, title, created_at FROM clients WHERE id = ?',
)


const insertClient = db.prepare('INSERT INTO clients (title) VALUES (?)')
const updateClient = db.prepare('UPDATE clients SET title = ? WHERE id = ?')
const deleteClient = db.prepare('DELETE FROM clients WHERE id = ?')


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

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const { title, error } = parseTitle(req.body?.title)

    if (error) {
        return res.status(400).json({ error })
    }

    const { lastInsertRowid } = insertClient.run(title)

    res.status(201).json(selectById.get(lastInsertRowid))
})

router.get ('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res
            .status(400)
            .json({ error: 'Параметр id должен быть положительным целым числом' })
    }

    const row = selectById.get(id)

    if (!row) {
        return res.status(404).json({ error: `Клиент с id=${id} не найден` })
    }

    res.json(row)
})

router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res
            .status(400)
            .json({ error: 'Параметр id должен быть положительным целым числом' })
    }

    if (!selectById.get(id)) {
        return res.status(404).json({ error: `Клиент с id=${id} не найден` })
    }

    const { title, error } = parseTitle(req.body?.title)

    if (error) {
        return res.status(400).json({ error })
    }

    updateClient.run(title, id)

    res.json(selectById.get(id))
})

router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id)

    if (id === null) {
        return res
            .status(400)
            .json({ error: 'Параметр id должен быть положительным целым числом' })
    }

    if (!selectById.get(id)) {
        return res.status(404).json({ error: `Клиент с id=${id} не найден` })
    }

    deleteClient.run(id)

    res.status(204).end()
})

module.exports = router