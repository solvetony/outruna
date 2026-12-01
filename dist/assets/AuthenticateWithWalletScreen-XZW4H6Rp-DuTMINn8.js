import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-BCUExil_.js';
import { G } from './ConnectWalletView-BLywHxyt-C9jTUhYB.js';
import './QrCode-cA9rnMIN-BEBYQEFx.js';
import './ModalFooter-BldNwiHO-DADovvBn.js';
import './CopyableText-CQapvaMr-CjWo4AOm.js';
import './check-DBkb1GHz.js';
import './createLucideIcon-DcJG6XcF.js';
import './copy-Cow12NuB.js';
import './Link-BdDilT2T-EdE-HTZM.js';
import './EmailInputForm-Cqo1mda8-0wqSEwAn.js';
import './ErrorMessage-D8VaAP5m-D9hRgC5m.js';
import './useI18n-DJGbXMkU-C7VxKG40.js';
import './WalletCards-DH1rqayz-W9hWnIJT.js';
import './styles-DVyDvTdj-BqT1KQnv.js';
import './Screen-Dtn4lspb-BQ6l2AA1.js';
import './index-CWARkn2w-CYj5ok_e.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
