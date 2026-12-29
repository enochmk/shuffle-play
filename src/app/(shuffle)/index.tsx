import { Home } from "../../home";
import { Results } from "../../results";
import { useApp } from "../../state";
export default function Screen() {
  let { data } = useApp();
  return data.current ? (
    <Results key={data.current.id} s={data.current} />
  ) : (
    <Home />
  );
}
