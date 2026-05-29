import { defineApp } from "convex/server";
import aggregate from "@convex-dev/aggregate/convex.config";

const app = defineApp();
app.use(aggregate, { name: "postLikes" });
app.use(aggregate, { name: "commentLikes" });
app.use(aggregate, { name: "postComments" });
app.use(aggregate, { name: "followerCount" });
app.use(aggregate, { name: "followingCount" });

export default app;
