const { ValoracionServicio } = require('../../src/services/ValoracionServicio');
const { ValoracionRepositorio } = require('../../src/repositories/ValoracionRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { fixedClock } = require('../../src/clock');
const { EstadoPedido } = require('../../src/domain/estados');

describe('HU-16 · Valorar servicio y dejar propina (Pruebas unitarias)', () => {
    function buildServicio(horaIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(horaIso);
        const valoraciones = new ValoracionRepositorio();
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                id_repartidor: 'REP-01',
                estado: EstadoPedido.ENTREGADO,
                entregado_en: horaIso,
            },
        ]);
        const repartidores = new RepartidorRepositorio([
            {
                id_repartidor: 'REP-01',
                nombre: 'Marta Sánchez',
            },
        ]);
        const servicio = new ValoracionServicio({ valoraciones, pedidos, repartidores, clock });
        return { servicio, valoraciones, pedidos, repartidores, clock };
    }

    test.each([
        [0, false],
        [1, true],
        [5, true],
        [6, false],
    ])('HU-16 CA1 (RN-17) · Puntuación %s estrellas -> permitido=%s', (puntuacion, permitido) => {
        const { servicio, repartidores } = buildServicio();

        const payload = {
            id_pedido: 'PED-01',
            id_cliente: 'CLI-01',
            puntuacion_restaurante: puntuacion,
            puntuacion_repartidor: puntuacion,
            propina: 3.5,
        };

        if(permitido)
        {
            const val = servicio.crearValoracion(payload);
            expect(val.puntuacion_restaurante).toBe(puntuacion);
            expect(repartidores.findById('REP-01').propinas_recibidas).toBe(3.5);
        }
        else
        {
            expect(() => servicio.crearValoracion(payload)).toThrow(
                'La puntuación debe estar entre 1 y 5 estrellas',
            );
        }
    });

    test.each([
        [86400, true],
        [86401, false],
    ])('HU-16 CA2 (RN-17) · Modificar valoración tras %s s -> permitido=%s', (segundos, permitido) => {
        const { servicio, clock } = buildServicio();

        const val = servicio.crearValoracion({
            id_pedido: 'PED-01',
            id_cliente: 'CLI-01',
            puntuacion_restaurante: 4,
            puntuacion_repartidor: 5,
            propina: 2,
        });

        clock.advanceSeconds(segundos);

        if(permitido)
        {
            const editada = servicio.modificarValoracion(val.id_valoracion, {
                id_cliente: 'CLI-01',
                puntuacion_restaurante: 5,
            });
            expect(editada.puntuacion_restaurante).toBe(5);
        }
        else
        {
            expect(() =>
                servicio.modificarValoracion(val.id_valoracion, {
                    id_cliente: 'CLI-01',
                    puntuacion_restaurante: 5,
                }),
            ).toThrow('El plazo de 24 horas para modificar la valoración ha expirado');
        }
    });
});
