import 'reflect-metadata';

jest.mock('../../../auth/guards/jwt-auth.guard', () => ({
  JwtAuthGuard: class JwtAuthGuard {},
}));
jest.mock('../../../auth/guards/roles.guard', () => ({
  RolesGuard: class RolesGuard {},
}));

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TrainerCompetenciesController } from '../competencies/trainer-competencies.controller';
import {
  CreateCompetencyDto,
  CreateOutcomeDto,
  ReorderDto,
} from '../competencies/dto/competency-setup.dto';
import { SaveResultsDto } from './dto/grades.dto';
import { TrainerGradesController } from './trainer-grades.controller';

const ID = '11111111-1111-4111-8111-111111111111';
const result = {
  enrollmentId: ID,
  outcomeId: ID,
  status: 'PASSED',
  method: 'ORAL',
  dateChecked: '2026-11-01',
  expectedUpdatedAt: null,
};

const failures = async (type: new () => object, body: object) =>
  (await validate(plainToInstance(type, body), { whitelist: true })).length;

describe('grading input', () => {
  const check = (change: object) =>
    failures(SaveResultsDto, { results: [{ ...result, ...change }] });

  it('accepts a complete result', async () => {
    await expect(check({})).resolves.toBe(0);
  });

  it('accepts a started assessment without a method', async () => {
    await expect(check({ status: 'PENDING', method: undefined })).resolves.toBe(
      0,
    );
  });

  it.each([
    ['no method', { method: undefined }],
    ['an unknown method', { method: 'ONLINE' }],
    ['not yet assessed as a result', { status: 'NOT_YET_ASSESSED' }],
    ['a score', { status: 85 }],
    ['a bad date', { dateChecked: '01/11/2026' }],
    ['a bad id', { enrollmentId: 'abc' }],
    ['a long remark', { remarks: 'a'.repeat(501) }],
    ['a long reason', { reason: 'a'.repeat(501) }],
    ['a NUL character', { remarks: 'a\u0000' + 'b' }],
    ['no expected version', { expectedUpdatedAt: undefined }],
  ])('refuses %s', async (_label, change) => {
    await expect(check(change)).resolves.toBeGreaterThan(0);
  });

  it.each([
    ['an empty list', []],
    ['more than 200 results', Array(201).fill(result)],
  ])('refuses %s', async (_label, results) => {
    await expect(
      failures(SaveResultsDto, { results }),
    ).resolves.toBeGreaterThan(0);
  });

  it('drops a grader sent by the client', async () => {
    const dto = plainToInstance(SaveResultsDto, {
      results: [{ ...result, assessed_by: ID }],
    });
    await validate(dto, { whitelist: true });
    expect(dto.results[0]).not.toHaveProperty('assessed_by');
  });
});

describe('setup input', () => {
  const competency = { category: 'CORE', code: 'C1', title: 'Weld' };

  it('accepts a competency and trims it', async () => {
    const dto = plainToInstance(CreateCompetencyDto, {
      ...competency,
      code: '  C1 ',
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.code).toBe('C1');
  });

  it.each([
    ['an unknown category', { category: 'OTHER' }],
    ['a blank code', { code: '  ' }],
    ['a code over 10', { code: 'a'.repeat(11) }],
    ['a blank title', { title: '' }],
    ['a long title', { title: 'a'.repeat(201) }],
    ['a long source note', { sourceReference: 'a'.repeat(201) }],
    ['a NUL character', { title: 'a\u0000' + 'b' }],
  ])('refuses %s', async (_label, change) => {
    await expect(
      failures(CreateCompetencyDto, { ...competency, ...change }),
    ).resolves.toBeGreaterThan(0);
  });

  it.each([0, 1000, 1.5, '1'])('refuses outcome number %s', async (number) => {
    await expect(
      failures(CreateOutcomeDto, { number, description: 'x' }),
    ).resolves.toBeGreaterThan(0);
  });

  it('refuses a competency listed twice in a new order', async () => {
    const entry = { competencyId: ID, outcomeIds: [] };
    await expect(
      failures(ReorderDto, { competencies: [entry, entry] }),
    ).resolves.toBeGreaterThan(0);
  });
});

describe.each([
  [TrainerGradesController, 'trainer/grades'],
  [TrainerCompetenciesController, 'trainer/competencies'],
])('%p', (controller, path) => {
  it('is for logged-in trainers only', () => {
    expect(Reflect.getMetadata('path', controller)).toBe(path);
    expect(Reflect.getMetadata('roles', controller)).toEqual(['TRAINER']);
    const guards = Reflect.getMetadata('__guards__', controller) as {
      name: string;
    }[];
    expect(guards.map((g) => g.name)).toEqual(['JwtAuthGuard', 'RolesGuard']);
  });
});

describe('TrainerGradesController', () => {
  it('passes the logged-in user, not anything from the request', async () => {
    const service = { save: jest.fn() };
    const controller = new TrainerGradesController(service as never);
    await controller.save({ id: 'me' } as never, ID, { results: [] });
    expect(service.save).toHaveBeenCalledWith('me', ID, { results: [] });
  });
});
