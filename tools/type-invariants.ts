import type { hc } from "hono/client";
import type { Restroom as SharedRestroom } from "shared";
import type { Restroom as ClientRestroom } from "../client/src/features/restrooms/types";
import type { AppType } from "../server/src/client";

type Expect<T extends true> = T;
type Equal<A, B> =
	(<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
		? true
		: false;

type _ClientContractMatchesShared = Expect<
	Equal<ClientRestroom, SharedRestroom>
>;
type _InvalidBuildingRejected = Expect<
	Equal<"East" extends SharedRestroom["building"] ? true : false, false>
>;
type _InvalidGenderRejected = Expect<
	Equal<"robot" extends SharedRestroom["gender"] ? true : false, false>
>;
type _RestroomIdIsString = Expect<Equal<SharedRestroom["restroomId"], string>>;
type _RpcClientHasRestroomsResource = Expect<
	Equal<
		"restrooms" extends keyof ReturnType<typeof hc<AppType>> ? true : false,
		true
	>
>;
type _RpcListIsCallable = Expect<
	Equal<
		ReturnType<typeof hc<AppType>>["restrooms"]["$get"] extends (
			...args: never[]
		) => unknown
			? true
			: false,
		true
	>
>;

export type TypeInvariants = [
	_ClientContractMatchesShared,
	_InvalidBuildingRejected,
	_InvalidGenderRejected,
	_RestroomIdIsString,
	_RpcClientHasRestroomsResource,
	_RpcListIsCallable,
];
