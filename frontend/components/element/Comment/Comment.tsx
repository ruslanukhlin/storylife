import { FC } from "react";
import { Avatar, Typography } from "@mui/material";
import { red } from "@mui/material/colors";
import { Comment } from "../Post/Posts";
import { dateFormater } from "../../../util/dateFormat";
import { avatarUrl } from "../../../util/mediaUrl";
import LinkContent from "../../ui/LinkWrapper";

import styles from "./Comment.module.scss";

const Comment: FC<{ comment: Comment }> = ({ comment }) => {
  return (
    <div className={styles.Comment}>
      <LinkContent href={"/" + comment.user.id}>
        <Avatar
          sx={{ bgcolor: red[500] }}
          aria-label="recipe"
          className={styles.Avatar}
          src={avatarUrl(comment.user.img)}
        >
          {comment.user.login[0]}
        </Avatar>
      </LinkContent>

      <div>
        <Typography variant="body1">{comment.user.login}</Typography>
        <Typography variant="body2">
          {dateFormater(comment.created_at)}
        </Typography>
        <Typography variant="subtitle1">{comment.txt}</Typography>
      </div>
    </div>
  );
};

export default Comment;
