import {
  IconButton,
  InputAdornment,
  TextField,
  TextFieldProps,
} from "@mui/material";
import { FC, useState } from "react";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

type PasswordFieldProps = TextFieldProps & { toggleClassName?: string };

const PasswordField: FC<PasswordFieldProps> = ({
  toggleClassName,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const toggleShowPassword = () => setShowPassword((show) => !show);

  return (
    <TextField
      {...props}
      type={showPassword ? "text" : "password"}
      InputProps={{
        endAdornment: (
          <IconButton
            size="small"
            onClick={toggleShowPassword}
            className={toggleClassName}
          >
            <InputAdornment position="end">
              {showPassword ? <VisibilityOff /> : <Visibility />}
            </InputAdornment>
          </IconButton>
        ),
      }}
    />
  );
};

export default PasswordField;
