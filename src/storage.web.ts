export const read = () =>
  typeof window === "undefined"
    ? null
    : window.localStorage.getItem("shuffler-v1");
export const write = (data: string) =>
  window.localStorage.setItem("shuffler-v1", data);
