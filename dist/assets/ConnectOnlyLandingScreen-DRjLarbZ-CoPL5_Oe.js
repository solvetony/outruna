import { l, u, W as We, P, A, a as u$1, t, i } from './index-BK2O8nhS.js';
import { G } from './ConnectWalletView-BLywHxyt-CVU4qc5I.js';
import './QrCode-cA9rnMIN-LoGufXd4.js';
import './ModalFooter-BldNwiHO-DCuCUOJ-.js';
import './CopyableText-CQapvaMr-CxfFIT9j.js';
import './check-ui29NTC2.js';
import './createLucideIcon-UonhZDUb.js';
import './copy-3z6DiP6F.js';
import './Link-BdDilT2T-FR5xsjgY.js';
import './EmailInputForm-Cqo1mda8-C0qTd1oT.js';
import './ErrorMessage-D8VaAP5m-BjkU9u70.js';
import './useI18n-DJGbXMkU-DMgOl0PM.js';
import './WalletCards-DH1rqayz-DC2tW-uL.js';
import './styles-DVyDvTdj-BY4kDMfw.js';
import './Screen-Dtn4lspb-iKDr0kBj.js';
import './index-CWARkn2w-BTSXFxDP.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
