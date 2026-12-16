-- Aplicada únicamente a public.jimport_erp_demo_v1. No altera tablas de tienda.
-- Reutiliza el verificador administrativo existente sin conceder SELECT a jimport_admins.
alter policy "demo admin read own" on public.jimport_erp_demo_v1 to authenticated using (owner_id = (select auth.uid()) and (select public.jimport_is_admin()));
alter policy "demo admin insert own" on public.jimport_erp_demo_v1 to authenticated with check (owner_id = (select auth.uid()) and (select public.jimport_is_admin()));
alter policy "demo admin update own" on public.jimport_erp_demo_v1 to authenticated using (owner_id = (select auth.uid()) and (select public.jimport_is_admin())) with check (owner_id = (select auth.uid()) and (select public.jimport_is_admin()));
-- Prueba transaccional: inserción/lectura/actualización con dueño, conflicto por revisión anterior, rechazo a no administrador, ROLLBACK. Tabla DEMO sin registros persistentes.
