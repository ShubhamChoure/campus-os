import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ROLES,
  canBroadcastCirculars,
  canBuildForms,
  canManageAdminApprovals,
  canManageSuperAdmin,
  canManageWorkflows,
  checkRouteAccess,
  getRoleHomeRoute,
  getSidebarGroupsForRole,
  getTopNavLinksForRole,
  normalizeRole,
} from './roles';

describe('CampusOS Multi-Role Access & Navigation Rules', () => {
  it('routes every role to its dedicated landing screen', () => {
    assert.equal(getRoleHomeRoute('prospective'), '/discover');
    assert.equal(getRoleHomeRoute('student'), '/dashboard');
    assert.equal(getRoleHomeRoute('guardian'), '/guardian');
    assert.equal(getRoleHomeRoute('college_admin'), '/admin');
    assert.equal(getRoleHomeRoute('super_admin'), '/admin');
  });

  it('normalizes legacy and alias role names safely', () => {
    assert.equal(normalizeRole('parent'), 'guardian');
    assert.equal(normalizeRole('admin'), 'college_admin');
    assert.equal(normalizeRole('faculty'), 'college_admin');
    assert.equal(normalizeRole('unknown_role', 'prospective'), 'prospective');
  });

  it('enforces route-level RBAC boundaries across personas', () => {
    assert.equal(checkRouteAccess('student', '/admin').allowed, false);
    assert.equal(checkRouteAccess('student', '/guardian').allowed, false);
    assert.equal(checkRouteAccess('student', '/academics').allowed, true);

    assert.equal(checkRouteAccess('guardian', '/guardian').allowed, true);
    assert.equal(checkRouteAccess('guardian', '/documents').allowed, true);
    assert.equal(checkRouteAccess('guardian', '/admin').allowed, false);
    assert.equal(checkRouteAccess('guardian', '/marketplace').allowed, false);

    assert.equal(checkRouteAccess('prospective', '/admin').allowed, false);
    assert.equal(checkRouteAccess('prospective', '/dashboard').allowed, true);

    assert.equal(checkRouteAccess('college_admin', '/admin').allowed, true);
    assert.equal(checkRouteAccess('college_admin', '/marketplace').allowed, true);
    assert.equal(checkRouteAccess('super_admin', '/admin').allowed, true);
  });

  it('gates privileged admin, form builder, broadcast, and super admin capabilities', () => {
    assert.equal(canManageAdminApprovals('student'), false);
    assert.equal(canManageWorkflows('student'), false);
    assert.equal(canManageAdminApprovals('guardian'), false);
    assert.equal(canManageAdminApprovals('college_admin'), true);
    assert.equal(canManageWorkflows('college_admin'), true);
    assert.equal(canManageAdminApprovals('super_admin'), true);

    assert.equal(canManageSuperAdmin('college_admin'), false);
    assert.equal(canManageSuperAdmin('super_admin'), true);

    assert.equal(canBroadcastCirculars('student'), false);
    assert.equal(canBroadcastCirculars('college_admin'), true);

    assert.equal(canBuildForms('student'), false);
    assert.equal(canBuildForms('college_admin'), true);
  });

  it('provides non-empty sidebar groups and top nav links for all 5 roles', () => {
    for (const role of ALL_ROLES) {
      const groups = getSidebarGroupsForRole(role);
      const top = getTopNavLinksForRole(role);
      assert.ok(groups.length > 0, `sidebar groups missing for ${role}`);
      assert.ok(top.length >= 4, `top nav links missing for ${role}`);
    }
    const studentHrefs = getSidebarGroupsForRole('student').flatMap((g) => g.items.map((i) => i.href));
    assert.equal(studentHrefs.includes('/admin'), false);
    assert.equal(studentHrefs.includes('/guardian'), false);
  });
});
