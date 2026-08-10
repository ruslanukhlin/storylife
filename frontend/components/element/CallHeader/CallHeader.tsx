import { Avatar, Typography } from "@mui/material";
import { FC, memo } from "react";
import { avatarUrl } from "../../../util/mediaUrl";
import { Frend } from "../../../graphql/store/auth";

import styles from "./CallHeader.module.scss";

const CallHeader: FC<{ frend: Frend }> = ({ frend }) => {
  return (
    <div className={styles.CallWrapper}>
      <Avatar
        src={avatarUrl(frend!.img)}
        alt="contact"
        className={styles.CallImg}
      >
        {frend.login[0]}
      </Avatar>
      <Typography variant="h6">{frend.login}</Typography>
      <Typography variant="body1">{frend.phone}</Typography>
    </div>
  );
};

export default memo(CallHeader);
