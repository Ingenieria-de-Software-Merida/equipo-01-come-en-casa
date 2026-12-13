const data = require('../data/preloaded.json');
const
{
    createApp
} = require('./app');
const
{
    systemClock
} = require('./clock');
const
{
    InMemoryRepository
} = require('./repositories/InMemoryRepository');

const PORT = process.env.PORT || 3000;

// Aquí se crean los repositorios en memoria con los datos precargados, el reloj real
// y las implementaciones falsas de los servicios externos.
const app = createApp(
{
    // Repositorios iniciales de Come en Casa (SDD 3.1, 5.1–5.3)
    clientes: new InMemoryRepository(data.clientes || []),
    restaurantes: new InMemoryRepository(data.restaurantes || []),
    platos: new InMemoryRepository(data.platos || []),
    promociones: new InMemoryRepository(data.promociones || []),
    repartidores: new InMemoryRepository(data.repartidores || []),
    pedidos: new InMemoryRepository(data.pedidos || []),
    repartos: new InMemoryRepository(data.repartos || []),
    valoraciones: new InMemoryRepository(data.valoraciones || []),
    clock: systemClock,
});

app.listen(PORT, () =>
{
    console.log(`Backend en marcha en http://localhost:${PORT}`);
});