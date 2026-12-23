"use client";

import { PostEditor } from "@/components/admin/PostEditor";
import "./hide-sidebar.css";

export default function NewPostPage() {
  return <PostEditor mode="create" />;
}
