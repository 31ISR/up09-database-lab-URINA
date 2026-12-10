const express = require("express")
const clientsRouter = require("./routes/clients")
const ordersRouter = require("./routes/orders")
const reviewsRouter = require("./routes/reviews")

const app = express()

app.use(express.json())

app.use((req, res, next) => {
    const startedAt = new Date()

    res.on("finish", () => {
        console.log(
            `${startedAt.toISOString()} - ${req.method} ${req.originalUrl}`,
        )
    })

    next()
})

app.get("/api", (req, res) => {
    res.json({ message: "Service is healthy" })
})

app.use("/api/clients", clientsRouter)
app.use("/api/orders", ordersRouter)
app.use("/api/reviews", reviewsRouter)

app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Тело запроса содержит некорректный JSON" })
    }

    console.error(err)
    res.status(500).json({ error: "Внутренняя ошибка сервера" })
})

module.exports = app
