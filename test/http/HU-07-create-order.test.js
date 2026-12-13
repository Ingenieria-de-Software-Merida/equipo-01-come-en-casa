const request = require('supertest');
const { createApp } = require('../../src/app');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { PromocionRepositorio } = require('../../src/repositories/PromocionRepositorio');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { fixedClock } = require('../../src/clock');
const { MetodoPago, EstadoPedido } = require('../../src/domain/estados');

describe('HU-07 · POST /orders (Pruebas HTTP)', () => {
    function buildApp(horaIso = '2026-12-12T22:00:00.000Z')
    {
        const clock = fixedClock(horaIso);
        const pedidos = new PedidoRepositorio();
        const restaurantes = new InMemoryRepository([
            {
                id: 'RES-01',
                id_restaurante: 'RES-01',
                nombre: 'Casa Pepe',
                horario_cierre: '23:00',
                margen_cierre_min: 15,
            },
        ]);
        const platos = new InMemoryRepository([
            { id: 'PLT-01', id_plato: 'PLT-01', precio: 25, tiempo_preparacion_min: 15 },
        ]);
        const promociones = new PromocionRepositorio([
            { codigo: 'PROMO10', descuento_porcentaje: 10, activa: true },
        ]);

        return createApp({ pedidos, restaurantes, platos, promociones, clock });
    }

    test('201 Created · Crea pedido con envío gratis en primer pedido y calcula ETA', async () => {
        const app = buildApp();

        const res = await request(app)
            .post('/orders')
            .send({
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                lineas: [{ id_plato: 'PLT-01', cantidad: 1 }],
                metodo_pago: MetodoPago.TARJETA,
                distancia_km: 2,
            });

        expect(res.status).toBe(201);
        expect(res.body.estado).toBe(EstadoPedido.PENDIENTE_ACEPTACION);
        expect(res.body.gastos_envio).toBe(0);
        expect(res.body.tiempo_estimado_min).toBe(21);
    });

    test('400 Bad Request · Rechaza pago en efectivo superior a 40 €', async () => {
        const app = buildApp();

        const res = await request(app)
            .post('/orders')
            .send({
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                lineas: [{ id_plato: 'PLT-01', cantidad: 2 }],
                metodo_pago: MetodoPago.EFECTIVO,
            });

        expect(res.status).toBe(400);
        expect(res.body.reason).toBe('Los pagos en mano no pueden exceder los 40 €');
    });

    test('404 Not Found · Devuelve 404 si el restaurante no existe', async () => {
        const app = buildApp();

        const res = await request(app)
            .post('/orders')
            .send({
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-999',
                lineas: [{ id_plato: 'PLT-01', cantidad: 1 }],
                metodo_pago: MetodoPago.TARJETA,
            });

        expect(res.status).toBe(404);
        expect(res.body.reason).toBe('Restaurante no encontrado');
    });
});
