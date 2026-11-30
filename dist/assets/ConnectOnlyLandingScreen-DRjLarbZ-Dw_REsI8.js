import { l, u, W as We, P, A, a as u$1, t, i } from './index-Dcb3WQ3p.js';
import { G } from './ConnectWalletView-BLywHxyt-CiAikLoz.js';
import './QrCode-cA9rnMIN-DUiPHpIp.js';
import './ModalFooter-BldNwiHO-CZiUHQFv.js';
import './CopyableText-CQapvaMr-BR8yv0TM.js';
import './check-DD1B5-fk.js';
import './createLucideIcon-BTSN77dr.js';
import './copy-Cae5cW5u.js';
import './Link-BdDilT2T-B3j7Ja8K.js';
import './EmailInputForm-Cqo1mda8-DQYd1wtt.js';
import './ErrorMessage-D8VaAP5m-CjaZ2Uw0.js';
import './useI18n-DJGbXMkU-BtTtMNLd.js';
import './WalletCards-DH1rqayz-RQS0CW5d.js';
import './styles-DVyDvTdj-BXgBGafG.js';
import './Screen-Dtn4lspb-YnSZfEeI.js';
import './index-CWARkn2w-BgZ54DXK.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
