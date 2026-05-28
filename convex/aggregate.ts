import { DirectAggregate } from "@convex-dev/aggregate";
import { components } from "./_generated/api";
import { Id } from "./_generated/dataModel";

// Counts likes per post (namespace=postId, key=null, id=likeDocId)
export const postLikesAggregate = new DirectAggregate<{
  Key: null;
  Id: string;
  Namespace: Id<"posts">;
}>(components.postLikes);

// Counts likes per comment (namespace=commentId, key=null, id=likeDocId)
export const commentLikesAggregate = new DirectAggregate<{
  Key: null;
  Id: string;
  Namespace: Id<"comments">;
}>(components.commentLikes);

// Counts comments per post (namespace=postId, key=null, id=commentDocId)
export const postCommentsAggregate = new DirectAggregate<{
  Key: null;
  Id: string;
  Namespace: Id<"posts">;
}>(components.postComments);
