const { RestauranteServicio } = require('../../src/services/RestauranteServicio');
const { RestauranteRepositorio } = require('../../src/repositories/RestauranteRepositorio');
const { fixedClock } = require('../../src/clock');

describe('HU-04 · Pausar recepción de pedidos (Pruebas unitarias)', () => {
    function buildServicio(horaIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(horaIso);
        const restaurantes = new RestauranteRepositorio([
            {
                id_restaurante: 'RES-01',
                nombre: 'Casa Pepe',
            },
        ]);
        const servicio = new RestauranteServicio({ restaurantes, clock });
        return { servicio, restaurantes, clock };
    }

    test.each([
        [1, true],
        [60, true],
        [61, false],
        [null, false],
    ])('HU-04 CA1/CA2 (RN-04) · Duración %s min -> permitido=%s', (duracion, permitido) => {
        const { servicio, restaurantes, clock } = buildServicio();

        if(permitido)
        {
            const res = servicio.pausarRecepcion('RES-01', duracion);
            expect(res.pausaHasta).toBeDefined();
            expect(restaurantes.findById('RES-01').estaPausado(clock.now())).toBe(true);

            clock.advanceSeconds(duracion * 60);
            expect(restaurantes.findById('RES-01').estaPausado(clock.now())).toBe(false);
        }
        else
        {
            expect(() => servicio.pausarRecepcion('RES-01', duracion)).toThrow(
                'El límite máximo de pausa es de 60 minutos',
            );
        }
    });

    test('HU-04 CA1 (RN-04) · Bloquea modificación mientras la pausa está activa', () => {
        const { servicio, clock } = buildServicio();

        servicio.pausarRecepcion('RES-01', 30);
        clock.advanceSeconds(60);

        expect(() => servicio.pausarRecepcion('RES-01', 15)).toThrow(
            'La pausa no puede modificarse ni cancelarse una vez iniciada',
        );
    });
});
