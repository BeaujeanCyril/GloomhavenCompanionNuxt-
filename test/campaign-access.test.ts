import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { canHost, canWrite, levelOf, present, visibleWhere } from '../server/utils/campaignAccess.ts'

const camp = { ownerId: 'mj', players: [{ id: 1, userId: 'alice' }, { id: 2, userId: null }, { id: 3, userId: 'bob' }, { id: 4, userId: 'alice' }] }
const who = (id: string, extra = {}) => ({ id, isSuperAdmin: false, hasAppRole: false, ...extra })

describe('Niveau d\u2019acces', () => {
  test('le MJ est proprietaire, et ecrit', () => {
    const a = levelOf(who('mj'), camp)
    assert.equal(a?.level, 'owner')
    assert.equal(canWrite(a!.level), true)
  })
  test('un joueur rattache lit et ne modifie rien', () => {
    const a = levelOf(who('bob'), camp)
    assert.equal(a?.level, 'player')
    assert.deepEqual(a?.playerIds, [3])
    assert.equal(canWrite(a!.level), false)
  })
  test('un compte peut incarner plusieurs personnages', () => {
    assert.deepEqual(levelOf(who('alice'), camp)?.playerIds, [1, 4])
  })
  test('un inconnu n\u2019a aucun acces : la campagne n\u2019existe pas pour lui', () => {
    assert.equal(levelOf(who('eve'), camp), null)
  })
  test('le superadmin gere tout, meme sans etre rattache', () => {
    const a = levelOf(who('root', { isSuperAdmin: true }), camp)
    assert.equal(a?.level, 'admin')
    assert.equal(canWrite(a!.level), true)
  })
  test('campagne d\u2019avant les comptes (sans proprietaire) : seul le superadmin y entre', () => {
    const legacy = { ownerId: null, players: [{ id: 9, userId: null }] }
    assert.equal(levelOf(who('mj'), legacy), null)
    assert.equal(levelOf(who(''), legacy), null, 'un identifiant vide ne correspond jamais a un proprietaire nul')
    assert.equal(levelOf(who('root', { isSuperAdmin: true }), legacy)?.level, 'admin')
  })
  test('un personnage non rattache (userId nul) ne donne acces a personne', () => {
    assert.equal(levelOf(who('null'), camp), null)
    assert.equal(levelOf({ id: undefined as unknown as string, isSuperAdmin: false, hasAppRole: true }, camp), null)
  })
  test('avoir le droit du module n\u2019ouvre aucune campagne', () => {
    assert.equal(levelOf(who('eve', { hasAppRole: true }), camp), null)
  })
})

describe('Droit d\u2019heberger et visibilite', () => {
  test('creer une campagne exige le droit du module', () => {
    assert.equal(canHost(who('x')), false)
    assert.equal(canHost(who('x', { hasAppRole: true })), true)
  })
  test('liste : le superadmin voit tout, les autres leurs campagnes seulement', () => {
    assert.equal(visibleWhere(who('root', { isSuperAdmin: true })), undefined)
    assert.deepEqual(visibleWhere(who('bob')), { OR: [{ ownerId: 'bob' }, { players: { some: { userId: 'bob' } } }] })
  })
})

describe('Ce qu\u2019on montre', () => {
  const full = { id: 1, companyName: 'C', ownerId: 'mj', players: [{ id: 1, name: 'A', userId: 'alice' }, { id: 3, name: 'B', userId: 'bob' }, { id: 2, name: 'C', userId: null }] }
  test('un joueur ne voit ni l\u2019identifiant du MJ ni ceux de ses co-joueurs', () => {
    const v = present(full, 'player', 'bob') as any
    assert.equal(JSON.stringify(v).includes('alice'), false, 'l\u2019identifiant d\u2019alice ne doit pas fuir')
    assert.equal('ownerId' in v, false)
    assert.deepEqual(v.players.map((p: any) => [p.id, p.isMine, p.linked]), [[1, false, true], [3, true, true], [2, false, false]])
    assert.equal(v.level, 'player')
  })
  test('le MJ voit les rattachements', () => {
    const v = present(full, 'owner', 'mj') as any
    assert.equal(v.ownerId, 'mj')
    assert.equal(v.players[0].userId, 'alice')
  })
  test('present ne modifie pas l\u2019original', () => {
    present(full, 'player', 'bob')
    assert.equal(full.players[0]!.userId, 'alice')
  })
})
