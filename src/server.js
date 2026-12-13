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
const
{
    RestauranteRepositorio
} = require('./repositories/RestauranteRepositorio');
const
{
    PedidoRepositorio
} = require('./repositories/PedidoRepositorio');
const
{
    PromocionRepositorio
} = require('./repositories/PromocionRepositorio');
const
{
    RepartoRepositorio
} = require('./repositories/RepartoRepositorio');
const
{
    RepartidorRepositorio
} = require('./repositories/RepartidorRepositorio');
const
{
    ValoracionRepositorio
} = require('./repositories/ValoracionRepositorio');
const
{
    InMemoryPasarelaPago
} = require('./services/InMemoryPasarelaPago');

const PORT = process.env.PORT || 3000;

const clientes = (data.clientes || []).map((c) => (
{
    ...c,
    id: c.id || c.id_cliente,
}));

const platos = (data.platos || []).map((p) => (
{
    ...p,
    id: p.id || p.id_plato,
}));

// Aquí se crean los repositorios en memoria con los datos precargados, el reloj real
// y las implementaciones falsas de los servicios externos.
const app = createApp(
{
    clientes: new InMemoryRepository(clientes),
    restaurantes: new RestauranteRepositorio(data.restaurantes || []),
    platos: new InMemoryRepository(platos),
    promociones: new PromocionRepositorio(data.promociones || []),
    repartidores: new RepartidorRepositorio(data.repartidores || []),
    pedidos: new PedidoRepositorio(data.pedidos || []),
    repartos: new RepartoRepositorio(data.repartos || []),
    valoraciones: new ValoracionRepositorio(data.valoraciones || []),
    pasarelaPago: new InMemoryPasarelaPago(),
    clock: systemClock,
});

app.listen(PORT, () =>
{
    console.log(`Backend en marcha en http://localhost:${PORT}`);
});
