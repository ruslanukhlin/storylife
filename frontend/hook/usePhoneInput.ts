import { useState } from "react";

const EMPTY_PHONE_MASK = "+7 (";

const usePhoneInput = (initialValue = "") => {
  const [phone, setPhone] = useState(initialValue);

  const changePhone = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(e.target.value === EMPTY_PHONE_MASK ? "" : e.target.value);
  };

  return { phone, changePhone };
};

export default usePhoneInput;
