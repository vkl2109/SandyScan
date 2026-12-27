import {ImportCodes} from "../ImportCodes"
import {canImport} from "../../legacy"
import {useCodes} from '../../data'
import { 
    Accordion,
    Card, 
    Stack, 
    Text,
    TextInput,
} from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { 
    useAuthStore, 
    useSearchColorStore, 
    useSearchStore
} from "../../zustand";
import { useMemo } from "react";
import { CodeCard } from "./CodeCard";
import classes from './CodeCard.module.css'
import { ColorPicker } from "../utility";

export function SavedCodesCard () {
    const [ search, setSearch ] = useSearchStore((state) => [state.search, state.setSearch])
    const uid = useAuthStore((state) => state.uid)

    const loggedIn = useAuthStore((state) => state.isLogged)

    const [current, setCurrent ] = useSearchColorStore(state => [state.current, state.setCurrent])

    const {data,isError,isLoading,refetch}=useCodes(uid)
    const searchedCodes = useMemo(() => {
        let filteredCodes = isError ? [] : data ?? []
        if (current != '') {
            filteredCodes = filteredCodes.filter(code => code.color == current)
        } else if (search != '') {
            filteredCodes = filteredCodes.filter(code => code.name.toLowerCase().startsWith(search.toLowerCase()))
        }
        return filteredCodes
    },[current, data, search, isError])

    return(
        <Card
            shadow="sm" 
            p="xl"
            radius="xl"
            w="100%"
            >
            <Stack
                justify="flex-start"
                align="center"
                w="100%"
                >
                <TextInput 
                    size="xl"
                    radius="xl"
                    placeholder="search"
                    leftSection={<IconSearch />}
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                    />
                {!loggedIn ? 
                <Text
                    fs="italic"
                    fw="lighter"
                    >
                    Sign In for your codes...
                </Text>
                :
                <>
                    <ColorPicker 
                        current={current}
                        setCurrent={setCurrent}
                        />
                    {isLoading && <Text role="status">Loading codes…</Text>}
                    {isError && <button onClick={()=>void refetch()}>Retry loading codes</button>}
                    {!isLoading && !isError && !searchedCodes.length && <Text>No codes found</Text>}
                    <Accordion
                        key={uid}
                        w="100%" 
                        radius="md"
                        classNames={classes}
                        >
                        {searchedCodes.map((code, i) => {
                            return(
                                <CodeCard 
                                    key={code.id} 
                                    k={i}
                                    code={code}
                                    />
                            )
                        })}
                    </Accordion>
                    {canImport && data && !isError && <ImportCodes key={"import-"+uid} uid={uid} codes={data}/>}
                </>
                }
            </Stack>
        </Card>
    )
}