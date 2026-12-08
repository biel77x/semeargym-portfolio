import {describe,it,expect} from 'vitest';
import {directory,students,canViewWorkout,canEditWorkout,canViewTeam,assertWrite,workoutView} from '../src/domain.mjs';
describe('Role-bound student scope',()=>{
 it('limits a student to their identity even when another is active',()=>{expect(directory('student-a')).toHaveLength(1);expect(canViewWorkout('student-a',students[1])).toBe(false);expect(()=>workoutView('student-a',students[2].id,{})).toThrow('ACESSO_NEGADO')});
 it('does not grant a workout using Pass without valid check-in',()=>{expect(canViewWorkout('student-b',students[1])).toBe(false)});
 it('teacher can consult and edit, admin can view team but cannot edit in this demo',()=>{expect(canViewWorkout('teacher',students[3])).toBe(true);expect(canEditWorkout('teacher')).toBe(true);expect(canViewTeam('teacher')).toBe(false);expect(canEditWorkout('admin')).toBe(false);expect(canViewTeam('admin')).toBe(true)});
 it('rejects forged roles and stale revisions',()=>{expect(()=>directory('owner')).toThrow();expect(()=>assertWrite('student-a',students[0].id,1,1)).toThrow('ACESSO_NEGADO');expect(()=>assertWrite('teacher',students[0].id,1,2)).toThrow('CONFLITO_REVISAO');expect(()=>assertWrite('teacher',students[0].id,2,2)).not.toThrow()});
});
