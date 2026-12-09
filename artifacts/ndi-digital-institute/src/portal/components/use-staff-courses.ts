import { useEffect, useState } from "react";
import { apiFetch, useAuth } from "../auth-context";
import type { StaffCourse } from "./shared";

export function useStaffCourses() {
  const { user, token } = useAuth();
  const [courses, setCourses] = useState<StaffCourse[]>([]);
  const canManage = !!user && ["teacher", "admin", "super_admin"].includes(user.role);

  useEffect(() => {
    if (!canManage || !token) return;
    apiFetch("/courses", { token })
      .then((all: any[]) => setCourses(all.filter((c) => user!.role !== "teacher" || c.teacherId === user!.id).map((c) => ({ id: c.id, title: c.title }))))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id]);

  return { courses, canManage };
}
